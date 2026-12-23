import { useRef, useState } from 'react'
import { useChat } from '../store/chat'
import ModelSelector from './ModelSelector'

export default function ChatInput() {
  const {
    streaming, sendMessage, stopStreaming,
    enableThinking, enableWebSearch, setEnableThinking, setEnableWebSearch,
  } = useChat()
  const [text, setText] = useState('')
  const taRef = useRef<HTMLTextAreaElement>(null)

  const send = () => {
    const t = text.trim()
    if (!t || streaming) return
    setText('')
    if (taRef.current) taRef.current.style.height = 'auto'
    void sendMessage(t)
  }

  const autoResize = () => {
    const el = taRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 160) + 'px'
  }

  const toggleCls = (active: boolean) =>
    `flex items-center gap-1 rounded-full px-3 py-1.5 text-xs border transition ${
      active
        ? 'bg-blue-50 text-[#4d6bfe] border-blue-200 font-medium'
        : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'
    }`

  return (
    <div className="border-t border-gray-100 bg-white">
      <div className="max-w-3xl mx-auto px-4 pt-3 pb-4">
        <div className="border border-gray-200 rounded-2xl bg-white shadow-sm focus-within:border-[#4d6bfe] focus-within:ring-2 focus-within:ring-blue-100 transition">
          <textarea
            ref={taRef}
            rows={1}
            className="w-full resize-none px-4 pt-3 pb-1 text-[15px] outline-none bg-transparent max-h-40"
            placeholder="给 DeepSeek 发送消息…（Enter 发送，Shift+Enter 换行）"
            value={text}
            onChange={(e) => { setText(e.target.value); autoResize() }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                send()
              }
            }}
            maxLength={8000}
          />
          <div className="flex items-center gap-2 px-3 pb-2.5">
            <ModelSelector />
            <button type="button" className={toggleCls(enableThinking)} onClick={() => setEnableThinking(!enableThinking)} title="开启后模型先输出思考过程">
              🧠 深度思考
            </button>
            <button type="button" className={toggleCls(enableWebSearch)} onClick={() => setEnableWebSearch(!enableWebSearch)} title="开启后先联网搜索再回答">
              🌐 联网搜索
            </button>
            <div className="flex-1" />
            {streaming ? (
              <button
                type="button"
                onClick={stopStreaming}
                className="bg-red-500 hover:bg-red-600 text-white rounded-full px-4 py-1.5 text-xs font-medium transition"
              >
                ■ 停止
              </button>
            ) : (
              <button
                type="button"
                onClick={send}
                disabled={!text.trim()}
                className="bg-[#4d6bfe] hover:bg-[#3d5bee] disabled:opacity-40 text-white rounded-full px-4 py-1.5 text-xs font-medium transition"
              >
                发送 ➤
              </button>
            )}
          </div>
        </div>
        <div className="text-center text-[11px] text-gray-300 mt-2">
          内容由 AI 生成，请注意甄别
        </div>
      </div>
    </div>
  )
}