import { create } from 'zustand'
import api from '../services/api'
import type { User } from '../types'

interface AuthState {
  user: User | null
  ready: boolean
  init: () => Promise<void>
  login: (username: string, password: string) => Promise<void>
  register: (username: string, password: string, email?: string) => Promise<void>
  logout: () => void
}

function saveTokens(data: { access_token: string; refresh_token: string }) {
  localStorage.setItem('access_token', data.access_token)
  localStorage.setItem('refresh_token', data.refresh_token)
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  ready: false,

  init: async () => {
    if (!localStorage.getItem('access_token')) {
      set({ ready: true, user: null })
      return
    }
    try {
      const user = (await api.get('/auth/me')) as unknown as User
      set({ user, ready: true })
    } catch {
      set({ user: null, ready: true })
    }
  },

  login: async (username, password) => {
    const data = (await api.post('/auth/login', { username, password })) as unknown as { access_token: string; refresh_token: string }
    saveTokens(data)
    const user = (await api.get('/auth/me')) as unknown as User
    set({ user })
  },

  register: async (username, password, email) => {
    const data = (await api.post('/auth/register', { username, password, email: email || null })) as unknown as { access_token: string; refresh_token: string }
    saveTokens(data)
    const user = (await api.get('/auth/me')) as unknown as User
    set({ user })
  },

  logout: () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    set({ user: null })
  },
}))