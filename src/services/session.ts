export interface TokenPair {
  token: string
  refreshToken: string
  expiresAt: string
}

export interface Session extends Omit<TokenPair, 'refreshToken'> {
  id: string
  refreshToken?: string
}

const sessionKey = 'cohab.session'
export const sessionEnded = 'cohab:session-ended'

export function readSession(): Session | null {
  const saved = localStorage.getItem(sessionKey)
  if (saved) {
    try {
      const session = JSON.parse(saved) as Session | null
      if (session?.id && session.token && session.refreshToken && Number.isFinite(Date.parse(session.expiresAt))) {
        return session
      }
    } catch {
      return null
    }
    return null
  }

  const token = localStorage.getItem('token')
  const expiresAt = localStorage.getItem('tokenExpiresAt')
  if (token && token !== 'undefined' && expiresAt && Number.isFinite(Date.parse(expiresAt))) {
    return { id: token, token, expiresAt }
  }
  return null
}

function clearPreviousKeys() {
  localStorage.removeItem('token')
  localStorage.removeItem('tokenExpiresAt')
  localStorage.removeItem('expiresAt')
}

export function saveSession(pair: TokenPair, id: string = crypto.randomUUID()): Session {
  if (!pair?.token || !pair.refreshToken || !Number.isFinite(Date.parse(pair.expiresAt))) {
    throw new Error('Сервер не вернул данные для входа')
  }
  const session = { ...pair, id }
  localStorage.setItem(sessionKey, JSON.stringify(session))
  clearPreviousKeys()
  return session
}

export function clearSession() {
  clearPreviousKeys()
  localStorage.removeItem(sessionKey)
  window.dispatchEvent(new Event(sessionEnded))
}

window.addEventListener('storage', (event) => {
  const current = readSession()
  if (event.key === sessionKey && event.oldValue) {
    try {
      if ((JSON.parse(event.oldValue) as Session).id === current?.id) return
    } catch {
      if (current) return
    }
    window.dispatchEvent(new Event(sessionEnded))
  } else if ((event.key === 'token' || event.key === null) && !current) {
    window.dispatchEvent(new Event(sessionEnded))
  }
})
