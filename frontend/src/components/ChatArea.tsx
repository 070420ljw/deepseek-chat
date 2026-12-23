import { useEffect, useRef } from 'react'
import { useChat } from '../store/chat'
import MessageBubble from './MessageBubble'

export default function ChatArea() {
  const { messages, streaming } = useChat()
  const containerRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 250
    if (nearBottom) bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [messages, streaming])

  return (
    <div ref={containerRef} className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto px-4 py-6">
        {messages.length === 0 ? (
          <div className="h-[60vh] flex flex-col items-center justify-center text-center">
            <div className="text-4xl font-bold text-[#4d6bfe] mb-3">DeepSeek Chat</div>
            <div className="text-gray-500 mb-8">有什么可以帮你？</div>
            <div className="flex gap-3 text-xs text-gray-400">
              <span className="border border-gray-200 rounded-full px-3 py-1.5 bg-white">🧠 深度思考</span>
              <span className="border border-gray-200 rounded-full px-3 py-1.5 bg-white">🌐 联网搜索</span>
              <span className="border border-gray-200 rounded-full px-3 py-1.5 bg-white">📝 Markdown 流式渲染</span>
              <span className="border border-gray-200 rounded-full px-3 py-1.5 bg-white">⚡ Flash / V4 Pro 切换</span>
            </div>
          </div>
        ) : (
          messages.map((m) => <MessageBubble key={m.id} message={m} />)
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}