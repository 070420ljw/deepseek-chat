import axios from 'axios'

const api = axios.create({ baseURL: '/api/v1', timeout: 30000 })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let refreshPromise: Promise<string> | null = null

async function refreshAccessToken(): Promise<string> {
  const refreshToken = localStorage.getItem('refresh_token')
  if (!refreshToken) throw new Error('no refresh token')
  const resp = await axios.post('/api/v1/auth/refresh', { refresh_token: refreshToken })
  const data = resp.data.data
  localStorage.setItem('access_token', data.access_token)
  localStorage.setItem('refresh_token', data.refresh_token)
  return data.access_token
}

api.interceptors.response.use(
  (resp) => (resp.data && typeof resp.data === 'object' && 'data' in resp.data ? resp.data.data : resp.data),
  async (error) => {
    const original = error.config
    if (error.response?.status === 401 && original && !original._retry && localStorage.getItem('refresh_token')) {
      original._retry = true
      try {
        refreshPromise = refreshPromise || refreshAccessToken().finally(() => { refreshPromise = null })
        const token = await refreshPromise
        original.headers.Authorization = `Bearer ${token}`
        return api(original)
      } catch {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  },
)

export function errMsg(e: unknown, fallback = '请求失败'): string {
  const ax = e as { response?: { data?: { message?: string } }; message?: string }
  return ax?.response?.data?.message || ax?.message || fallback
}

export default api