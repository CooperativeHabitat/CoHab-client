import { ProblemDetail } from '@/error/types/serverErrorResponses'
import { apiRequest } from './api'
import { clearSession, readSession, saveSession, type TokenPair } from './session'

async function signIn(path: string, data: unknown, headers?: HeadersInit) {
  const { body } = await apiRequest<TokenPair>(path, {
    method: 'POST',
    headers,
    body: JSON.stringify(data),
  }, false)
  saveSession(body)
}

export const authService = {
  login(data: { username: string; password: string }) {
    return signIn('auth/login', data)
  },
  register(data: { username: string; password: string; firstname: string; lastname: string; birthDate: string }) {
    return signIn('auth/registration', data)
  },
  google(code: string) {
    return signIn('auth/google', { code }, { 'X-Requested-With': 'XMLHttpRequest' })
  },
  async isAuthenticated() {
    if (!readSession()) return false
    try {
      await apiRequest('auth/isAuthenticated', { method: 'POST' })
      return true
    } catch (error) {
      if (error instanceof ProblemDetail && error.status === 401) return false
      return !!readSession()
    }
  },
  logout: clearSession,
}
