import { useState } from 'react'
import type { WebRef } from '../types'

function hostname(url: string): string {
  try { return new URL(url).hostname } catch { return url }
}

export default function WebReferences({ refs }: { refs: WebRef[] }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="mt-3 border border-gray-200 rounded-lg bg-white">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
      >
        <span>🔗</span>
        <span>参考来源（{refs.length} 条）</span>
        <span className="ml-auto text-xs text-gray-400">{open ? '收起 ▲' : '展开 ▼'}</span>
      </button>
      {open && (
        <ol className="px-4 pb-3 space-y-2">
          {refs.map((r, i) => (
            <li key={r.url + i} className="text-sm leading-snug">
              <span className="text-gray-400 mr-1.5">[{i + 1}]</span>
              <a href={r.url} target="_blank" rel="noreferrer" className="text-[#4d6bfe] hover:underline">
                {r.title}
              </a>
              <span className="text-gray-400 text-xs ml-2">{hostname(r.url)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}