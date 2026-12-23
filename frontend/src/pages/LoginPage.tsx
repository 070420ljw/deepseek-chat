import { useState, type FormEvent } from 'react'
import { useAuth } from '../store/auth'
import { errMsg } from '../services/api'

export default function LoginPage() {
  const { login, register } = useAuth()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (mode === 'register') {
      if (username.trim().length < 3 || username.trim().length > 20) return setError('用户名需 3-20 个字符')
      if (password.length < 8 || password.length > 32) return setError('密码需 8-32 个字符')
    }
    setLoading(true)
    try {
      if (mode === 'login') await login(username.trim(), password)
      else await register(username.trim(), password, email.trim() || undefined)
    } catch (err) {
      setError(errMsg(err, mode === 'login' ? '登录失败' : '注册失败'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="h-full flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      <div className="w-[400px] bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
        <div className="text-center mb-6">
          <div className="text-3xl font-bold text-[#4d6bfe]">DeepSeek Chat</div>
          <div className="text-gray-400 text-sm mt-1">AI 智能对话助手</div>
        </div>

        <div className="flex mb-6 bg-gray-100 rounded-lg p-1">
          {(['login', 'register'] as const).map((m) => (
            <button
              key={m}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition ${mode === m ? 'bg-white shadow text-[#4d6bfe]' : 'text-gray-500'}`}
              onClick={() => { setMode(m); setError('') }}
              type="button"
            >
              {m === 'login' ? '登录' : '注册'}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-600 mb-1">用户名</label>
            <input
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#4d6bfe] focus:ring-2 focus:ring-blue-100"
              placeholder={mode === 'register' ? '3-20 个字符' : '请输入用户名'}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">密码</label>
            <input
              type="password"
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#4d6bfe] focus:ring-2 focus:ring-blue-100"
              placeholder={mode === 'register' ? '8-32 个字符' : '请输入密码'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {mode === 'register' && (
            <div>
              <label className="block text-sm text-gray-600 mb-1">邮箱（可选）</label>
              <input
                type="email"
                className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#4d6bfe] focus:ring-2 focus:ring-blue-100"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          )}
          {error && <div className="text-red-500 text-sm bg-red-50 rounded-lg px-3 py-2">{error}</div>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#4d6bfe] hover:bg-[#3d5bee] disabled:opacity-60 text-white rounded-lg py-2.5 text-sm font-medium transition"
          >
            {loading ? '提交中…' : mode === 'login' ? '登录' : '注册并登录'}
          </button>
        </form>
      </div>
    </div>
  )
}