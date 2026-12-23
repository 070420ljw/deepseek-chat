import type { Message } from '../types'
import MarkdownRenderer from './MarkdownRenderer'
import ThinkingBlock from './ThinkingBlock'
import WebReferences from './WebReferences'

export default function MessageBubble({ message }: { message: Message }) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end mb-5">
        <div className="max-w-[78%] bg-[#4d6bfe] text-white rounded-2xl rounded-tr-sm px-4 py-2.5 whitespace-pre-wrap break-words text-[15px]">
          {message.content}
        </div>
      </div>
    )
  }

  const thinkingActive = !!message.streaming && !message.content

  return (
    <div className="flex mb-6">
      <div className="w-8 h-8 rounded-full bg-[#4d6bfe] text-white flex items-center justify-center text-xs font-bold shrink-0 mr-3 mt-0.5">
        DS
      </div>
      <div className="min-w-0 flex-1">
        {message.searching && (
          <div className="text-sm text-gray-400 mb-2">🌐 正在联网搜索<span className="thinking-dots" /></div>
        )}
        {message.thinking_content && (
          <ThinkingBlock content={message.thinking_content} streaming={thinkingActive} seconds={message.thinkingSeconds} />
        )}
        <div className={`markdown-body ${message.streaming && !message.error ? 'streaming-cursor' : ''}`}>
          {message.content ? (
            <MarkdownRenderer content={message.content} />
          ) : !message.thinking_content && message.streaming ? (
            <span className="text-gray-400 text-sm thinking-dots">正在生成</span>
          ) : null}
        </div>
        {message.web_references && message.web_references.length > 0 && (
          <WebReferences refs={message.web_references} />
        )}
        {message.error && (
          <div className="mt-2 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
            ⚠️ {message.error}
          </div>
        )}
      </div>
    </div>
  )
}