import { useState } from 'react'
import { useAuth } from '../store/auth'
import { useChat } from '../store/chat'

export default function Sidebar() {
  const { user, logout } = useAuth()
  const { sessions, currentId, newSession, selectSession, renameSession, deleteSession } = useChat()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')

  const commitRename = async (id: string) => {
    const title = editTitle.trim()
    setEditingId(null)
    if (title && title.length <= 100) {
      const old = sessions.find((s) => s.id === id)?.title
      if (title !== old) await renameSession(id, title)
    }
  }

  return (
    <aside className="w-64 shrink-0 bg-[#f0f4ff] border-r border-gray-200 flex flex-col h-full">
      <div className="px-4 pt-5 pb-3">
        <div className="text-lg font-bold text-[#4d6bfe]">DeepSeek Chat</div>
      </div>
      <div className="px-3 pb-3">
        <button
          onClick={newSession}
          className="w-full flex items-center justify-center gap-1 bg-[#4d6bfe] hover:bg-[#3d5bee] text-white rounded-lg py-2 text-sm font-medium transition"
        >
          ＋ 新建会话
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 space-y-0.5">
        {sessions.length === 0 && (
          <div className="text-center text-gray-400 text-xs mt-8">暂无会话，点击上方按钮开始</div>
        )}
        {sessions.map((s) => (
          <div
            key={s.id}
            onClick={() => { if (editingId !== s.id) void selectSession(s.id) }}
            className={`group flex items-center gap-1 px-3 py-2.5 rounded-lg cursor-pointer text-sm transition ${
              currentId === s.id ? 'bg-white shadow-sm text-[#4d6bfe] font-medium' : 'text-gray-700 hover:bg-white/60'
            }`}
          >
            {editingId === s.id ? (
              <input
                autoFocus
                className="flex-1 min-w-0 border border-[#4d6bfe] rounded px-1.5 py-0.5 text-sm outline-none"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void commitRename(s.id)
                  if (e.key === 'Escape') setEditingId(null)
                }}
                onBlur={() => void commitRename(s.id)}
                maxLength={100}
              />
            ) : (
              <>
                <span className="flex-1 truncate">💬 {s.title}</span>
                <span className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                  <button
                    title="重命名"
                    className="text-gray-400 hover:text-[#4d6bfe] px-0.5"
                    onClick={(e) => { e.stopPropagation(); setEditingId(s.id); setEditTitle(s.title) }}
                  >
                    ✏️
                  </button>
                  <button
                    title="删除"
                    className="text-gray-400 hover:text-red-500 px-0.5"
                    onClick={(e) => {
                      e.stopPropagation()
                      if (window.confirm(`确定删除会话「${s.title}」吗？`)) void deleteSession(s.id)
                    }}
                  >
                    🗑️
                  </button>
                </span>
              </>
            )}
          </div>
        ))}
      </div>

      <div className="border-t border-gray-200 px-4 py-3 flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-[#4d6bfe] text-white flex items-center justify-center text-sm font-medium shrink-0">
          {user?.username?.slice(0, 1).toUpperCase()}
        </div>
        <span className="flex-1 truncate text-sm text-gray-700">{user?.username}</span>
        <button onClick={logout} className="text-xs text-gray-400 hover:text-red-500" title="退出登录">
          退出
        </button>
      </div>
    </aside>
  )
}