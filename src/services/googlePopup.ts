interface CodeClient {
  requestCode(): void
}

interface GoogleIdentity {
  accounts: {
    oauth2: {
      initCodeClient(config: {
        client_id: string
        scope: string
        ux_mode: 'popup'
        callback: (response: { code?: string }) => void
        error_callback: (error: { type: string }) => void
      }): CodeClient
    }
  }
}

const browser = window as Window & { google?: GoogleIdentity }
let loading: Promise<GoogleIdentity> | undefined

function loadGoogleIdentity(): Promise<GoogleIdentity> {
  if (browser.google) return Promise.resolve(browser.google)
  loading ??= new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = () => {
      if (browser.google) resolve(browser.google)
      else reject(new Error('Вход через Google недоступен'))
    }
    script.onerror = () => {
      script.remove()
      reject(new Error('Не удалось загрузить вход через Google'))
    }
    document.head.append(script)
  }).catch((error) => {
    loading = undefined
    throw error
  })
  return loading
}

export async function configuredGoogleClientId(): Promise<string> {
  const builtInId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || ''
  if (import.meta.env.DEV) return builtInId

  try {
    const response = await fetch('/google-config.json')
    if (response.ok && response.headers.get('Content-Type')?.includes('application/json')) {
      const { clientId } = await response.json()
      if (typeof clientId === 'string' && clientId.trim()) return clientId.trim()
    }
  } catch {
    // Builds served outside the Docker image can use their bundled client ID.
  }
  return builtInId
}

export async function prepareGooglePopup(
  clientId: string,
  onCode: (code: string) => void,
  onError: (message?: string) => void,
): Promise<CodeClient> {
  const google = await loadGoogleIdentity()
  return google.accounts.oauth2.initCodeClient({
    client_id: clientId,
    scope: 'openid email profile',
    ux_mode: 'popup',
    callback: ({ code }) => code ? onCode(code) : onError('Google не вернул код для входа'),
    error_callback: ({ type }) => {
      onError(type === 'popup_closed' ? undefined : 'Не удалось открыть окно входа через Google')
    },
  })
}
