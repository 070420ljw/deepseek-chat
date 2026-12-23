export type ModelId = 'deepseek-flash' | 'deepseek-v4-pro'

export interface User {
  id: number
  username: string
  email: string | null
  created_at: string
}

export interface Session {
  id: string
  title: string
  model: ModelId
  created_at: string
  updated_at: string
  message_count: number
}

export interface WebRef {
  title: string
  url: string
  text: string
}

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  thinking_content?: string | null
  web_references?: WebRef[] | null
  token_usage?: Record<string, number> | null
  created_at: string
  /** 前端流式状态 */
  streaming?: boolean
  searching?: boolean
  thinkingSeconds?: number
  error?: string
}

export interface ChatOptions {
  model: ModelId
  enableThinking: boolean
  enableWebSearch: boolean
}