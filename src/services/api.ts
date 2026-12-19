import { ProblemDetail } from '@/error/types/serverErrorResponses'
import { clearSession, readSession, saveSession, type Session, type TokenPair } from './session'

const apiBaseUrl = import.meta.env.VITE_COHAB_API_URL || '/api/v1/'
const refreshes = new Map<string, Promise<Session | null>>()

async function handleApiError(response: Response): Promise<never> {
  const body = await response.json().catch(() => null)
  throw new ProblemDetail(
    body?.title || response.statusText,
    response.status,
    body?.detail || (response.status === 401 ? 'Войдите в аккаунт' : `Ошибка запроса (${response.status})`),
    new Date(body?.timestamp ?? Date.now()),
    Array.isArray(body?.fieldErrors) ? body.fieldErrors : [],
  )
}

async function send(url: string, options: RequestInit, token?: string) {
  const headers = new Headers(options.headers)
  if (options.body && !(options.body instanceof URLSearchParams)) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  else headers.delete('Authorization')
  return fetch(apiBaseUrl + url, { ...options, headers })
}

function refreshSession(previous: Session): Promise<Session | null> {
  const existing = refreshes.get(previous.id)
  if (existing) return existing

  const exchange = async () => {
    const current = readSession()
    if (current?.id !== previous.id) return null
    if (current.token !== previous.token) return current
    if (!current.refreshToken) {
      clearSession()
      return null
    }
    const response = await send('auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: current.refreshToken }),
    })

    const latest = readSession()
    if (latest?.id !== current.id) return null
    if (latest.token !== current.token) return latest
    if (response.status === 401) {
      clearSession()
      return null
    }
    if (!response.ok) return handleApiError(response)
    const pair = await response.json() as TokenPair
    if (readSession()?.token !== current.token) return null
    return saveSession(pair, current.id)
  }

  const refresh = (async () => {
    if (navigator.locks) return await navigator.locks.request('cohab:refresh-session', exchange)
    return exchange()
  })().finally(() => refreshes.delete(previous.id))
  refreshes.set(previous.id, refresh)
  return refresh
}

async function validSession() {
  const current = readSession()
  return current && Date.parse(current.expiresAt) <= Date.now() ? refreshSession(current) : current
}

function missingSession() {
  return new ProblemDetail('Unauthorized', 401, 'Войдите в аккаунт', new Date(), [])
}

export async function getAccessToken(): Promise<string> {
  const session = await validSession()
  if (!session) throw missingSession()
  return session.token
}

export async function apiRequest<T = any>(url: string, options: RequestInit = {}, authenticated = true) {
  const session = authenticated ? await validSession() : null
  if (authenticated && !session) throw missingSession()

  let response = await send(url, options, session?.token)
  if (session && response.status === 401) {
    const refreshed = await refreshSession(session)
    if (!refreshed) throw missingSession()
    response = await send(url, options, refreshed.token)
    if (response.status === 401 && readSession()?.token === refreshed.token) clearSession()
  }
  if (!response.ok) return handleApiError(response)

  const body = (response.status === 204 || !response.headers.get('Content-Type')?.includes('json')
    ? null
    : await response.json()) as T
  if (session && readSession()?.id !== session.id) throw missingSession()
  return { body, ok: response.ok, status: response.status }
}

export const apiService = {
  get<T = any>(url: string) {
    return apiRequest<T>(url)
  },
  post<T = any>(url: string, data: unknown) {
    return apiRequest<T>(url, { method: 'POST', body: JSON.stringify(data) })
  },
  put<T = any>(url: string, data: unknown) {
    return apiRequest<T>(url, { method: 'PUT', body: JSON.stringify(data) })
  },
  delete(url: string, data?: unknown) {
    return apiRequest(url, { method: 'DELETE', body: JSON.stringify(data) })
  },
}
