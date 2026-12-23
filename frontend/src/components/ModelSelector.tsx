import { useEffect, useRef, useState } from 'react'
import { useChat } from '../store/chat'
import type { ModelId } from '../types'

const MODELS: { id: ModelId; name: string; desc: string }[] = [
  { id: 'deepseek-flash', name: 'Flash', desc: 'DeepSeek-V4.1-Flash · 快速响应' },
  { id: 'deepseek-v4-pro', name: 'V4 Pro', desc: 'DeepSeek-V4-Pro · 旗舰质量' },
]

export default function ModelSelector() {
  const { model, setModel } = useChat()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const current = MODELS.find((m) => m.id === model) ?? MODELS[0]

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1 border border-gray-200 bg-white hover:bg-gray-50 rounded-full px-3 py-1.5 text-xs text-gray-600 transition"
        title="切换模型"
      >
        ⚡ {current.name} <span className="text-gray-400">▾</span>
      </button>
      {open && (
        <div className="absolute bottom-full mb-2 left-0 w-64 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden z-10">
          {MODELS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => { setModel(m.id); setOpen(false) }}
              className={`w-full text-left px-4 py-2.5 hover:bg-gray-50 transition ${model === m.id ? 'bg-blue-50/60' : ''}`}
            >
              <div className="flex items-center gap-2 text-sm font-medium text-gray-800">
                {m.name}
                {model === m.id && <span className="text-[#4d6bfe] text-xs">✓ 当前</span>}
              </div>
              <div className="text-xs text-gray-400 mt-0.5">{m.desc}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}