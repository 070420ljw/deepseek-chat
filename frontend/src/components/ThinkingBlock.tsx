import { useEffect, useState } from 'react'

interface Props {
  content: string
  streaming: boolean
  seconds?: number
}

export default function ThinkingBlock({ content, streaming, seconds }: Props) {
  const [open, setOpen] = useState(true)

  // 思考结束（正文开始输出）后自动折叠
  useEffect(() => { if (!streaming) setOpen(false) }, [streaming])

  return (
    <div className="mb-3 border border-gray-200 rounded-lg bg-[#fafbfc] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
      >
        <span>🧠</span>
        <span className={streaming ? 'thinking-dots' : ''}>
          {streaming ? '正在深度思考' : `已深度思考${seconds ? `（用时 ${seconds} 秒）` : ''}`}
        </span>
        <span className="ml-auto text-xs text-gray-400">{open ? '收起 ▲' : '展开 ▼'}</span>
      </button>
      {open && (
        <div className="px-4 pb-3 text-[13px] leading-relaxed text-gray-500 whitespace-pre-wrap break-words border-l-2 border-gray-200 ml-3 max-h-64 overflow-y-auto">
          {content}
        </div>
      )}
    </div>
  )
}