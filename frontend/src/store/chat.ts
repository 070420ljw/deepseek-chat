import { create } from 'zustand'
import { fetchEventSource } from '@microsoft/fetch-event-source'
import api from '../services/api'
import type { Message, ModelId, Session, WebRef } from '../types'

interface ChatState {
  sessions: Session[]
  currentId: string | null
  messages: Message[]
  streaming: boolean
  model: ModelId
  enableThinking: boolean
  enableWebSearch: boolean
  loadSessions: () => Promise<void>
  selectSession: (id: string) => Promise<void>
  newSession: () => void
  renameSession: (id: string, title: string) => Promise<void>
  deleteSession: (id: string) => Promise<void>
  setModel: (m: ModelId) => void
  setEnableThinking: (v: boolean) => void
  setEnableWebSearch: (v: boolean) => void
  sendMessage: (text: string) => Promise<void>
  stopStreaming: () => void
}

let abortCtrl: AbortController | null = null

export const useChat = create<ChatState>((set, get) => ({
  sessions: [],
  currentId: null,
  messages: [],
  streaming: false,
  model: 'deepseek-flash',
  enableThinking: false,
  enableWebSearch: false,

  loadSessions: async () => {
    const sessions = await api.get<Session[]>('/sessions')
    set({ sessions: sessions as never })
  },

  selectSession: async (id) => {
    if (get().streaming) get().stopStreaming()
    const messages = await api.get<Message[]>(`/sessions/${id}/messages`)
    const session = get().sessions.find((s) => s.id === id)
    set({
      currentId: id,
      messages: (messages as never as Message[]).map((m) => ({ ...m, streaming: false })),
      model: session?.model ?? get().model,
    })
  },

  newSession: () => {
    if (get().streaming) get().stopStreaming()
    set({ currentId: null, messages: [] })
  },

  renameSession: async (id, title) => {
    await api.put(`/sessions/${id}`, { title })
    set((st) => ({ sessions: st.sessions.map((s) => (s.id === id ? { ...s, title } : s)) }))
  },

  deleteSession: async (id) => {
    await api.delete(`/sessions/${id}`)
    set((st) => ({
      sessions: st.sessions.filter((s) => s.id !== id),
      ...(st.currentId === id ? { currentId: null, messages: [] } : {}),
    }))
  },

  setModel: (m) => set({ model: m }),
  setEnableThinking: (v) => set({ enableThinking: v }),
  setEnableWebSearch: (v) => set({ enableWebSearch: v }),

  sendMessage: async (text) => {
    if (get().streaming || !text.trim()) return
    let sessionId = get().currentId
    if (!sessionId) {
      const s = (await api.post('/sessions', { model: get().model })) as never as Session
      sessionId = s.id
      set((st) => ({ currentId: s.id, sessions: [s, ...st.sessions] }))
    }

    const assistantId = 'a-' + Date.now()
    const userMsg: Message = { id: 'u-' + Date.now(), role: 'user', content: text, created_at: new Date().toISOString() }
    const assistantMsg: Message = { id: assistantId, role: 'assistant', content: '', streaming: true, created_at: new Date().toISOString() }
    set((st) => ({ messages: [...st.messages, userMsg, assistantMsg], streaming: true }))

    // token 缓冲 + 50ms 节流刷新，避免每个 token 触发整棵 Markdown 重渲染
    let contentBuf = ''
    let thinkingBuf = ''
    let refs: WebRef[] | null = null
    let searching = false
    let thinkingStart = 0
    let thinkingSeconds: number | undefined
    let flushTimer: number | null = null

    const flush = () => {
      if (flushTimer !== null) { clearTimeout(flushTimer); flushTimer = null }
      if (!contentBuf && !thinkingBuf && refs === null && !searching && thinkingSeconds === undefined) return
      const c = contentBuf; const t = thinkingBuf; const r = refs; const se = searching; const ts = thinkingSeconds
      contentBuf = ''; thinkingBuf = ''
      set((st) => ({
        messages: st.messages.map((m) => m.id === assistantId ? {
          ...m,
          content: m.content + c,
          thinking_content: t ? (m.thinking_content || '') + t : m.thinking_content,
          ...(r !== null ? { web_references: r } : {}),
          searching: se,
          ...(ts !== undefined ? { thinkingSeconds: ts } : {}),
        } : m),
      }))
    }
    const scheduleFlush = () => { if (flushTimer === null) flushTimer = window.setTimeout(flush, 50) }

    abortCtrl = new AbortController()
    let done = false
    let errorMsg = ''
    const sid = sessionId

    try {
      await fetchEventSource('/api/v1/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('access_token')}`,
        },
        body: JSON.stringify({
          session_id: sid,
          message: text,
          model: get().model,
          enable_thinking: get().enableThinking,
          enable_web_search: get().enableWebSearch,
        }),
        signal: abortCtrl.signal,
        openWhenHidden: true,
        onopen: async (resp) => {
          if (!resp.ok) {
            let msg = `请求失败（${resp.status}）`
            try { const j = await resp.json(); msg = j.message || msg } catch { /* ignore */ }
            throw new Error(msg)
          }
        },
        onmessage: (ev) => {
          if (!ev.data) return
          let data: Record<string, unknown>
          try { data = JSON.parse(ev.data) } catch { return }
          if (ev.event === 'message') {
            const type = data.type as string
            if (type === 'token') {
              if (thinkingStart && thinkingSeconds === undefined) {
                thinkingSeconds = Math.max(1, Math.round((Date.now() - thinkingStart) / 1000))
              }
              contentBuf += data.content as string
              scheduleFlush()
            } else if (type === 'thinking') {
              if (!thinkingStart) thinkingStart = Date.now()
              thinkingBuf += data.content as string
              scheduleFlush()
            } else if (type === 'web_search') {
              refs = (data.results as WebRef[]) || []
              searching = false
              scheduleFlush()
            } else if (type === 'search_start') {
              searching = true
              scheduleFlush()
            }
          } else if (ev.event === 'done') {
            done = true
            flush()
            set((st) => ({
              streaming: false,
              messages: st.messages.map((m) => m.id === assistantId
                ? { ...m, id: (data.message_id as string) || m.id, streaming: false, searching: false, token_usage: data.usage as Message['token_usage'] }
                : m),
              sessions: st.sessions.map((s) => s.id === sid ? { ...s, title: (data.title as string) || s.title } : s),
            }))
            void get().loadSessions()
          } else if (ev.event === 'error') {
            done = true
            errorMsg = (data.message as string) || '服务异常'
          }
        },
        onclose: () => { if (!done) throw new Error('连接中断，请重试') },
        onerror: (err) => { throw err },
      })
    } catch (e) {
      const err = e as { name?: string; message?: string }
      if (err?.name !== 'AbortError') errorMsg = err?.message || '网络错误'
    } finally {
      flush()
      set((st) => ({
        streaming: false,
        messages: st.messages.map((m) => m.id === assistantId
          ? { ...m, streaming: false, searching: false, error: errorMsg || undefined, ...(thinkingSeconds !== undefined ? { thinkingSeconds } : {}) }
          : m),
      }))
      abortCtrl = null
    }
  },

  stopStreaming: () => { abortCtrl?.abort() },
}))