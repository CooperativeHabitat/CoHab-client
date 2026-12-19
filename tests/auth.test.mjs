import assert from 'node:assert/strict'
import { after, before, beforeEach, test } from 'node:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'vite'

const backing = new Map()
const browser = new EventTarget()
const expiresAt = new Date(Date.now() + 60_000).toISOString()
const expiredAt = new Date(0).toISOString()
const pair = { token: 'access-new', refreshToken: 'refresh-new', expiresAt }
const account = { username: 'test-member' }

let output
let apiRequest
let authService
let session
let calls
let ended

function respondWith(handler) {
  globalThis.fetch = async (url, options) => {
    const path = new URL(url, 'http://localhost').pathname
    const body = options.body ? JSON.parse(options.body) : undefined
    const authorization = options.headers.get('Authorization')
    const request = { path, body, authorization, headers: options.headers }
    calls.push(request)
    return handler(request)
  }
}

before(async () => {
  globalThis.window = browser
  globalThis.localStorage = {
    getItem: (key) => backing.get(key) ?? null,
    setItem: (key, value) => backing.set(key, value),
    removeItem: (key) => backing.delete(key),
  }
  output = await mkdtemp(join(tmpdir(), 'cohab-auth-test-'))
  await build({
    configFile: false,
    mode: 'test',
    envFile: false,
    logLevel: 'error',
    resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
    build: {
      ssr: true,
      outDir: output,
      rollupOptions: {
        input: {
          api: 'src/services/api.ts',
          session: 'src/services/session.ts',
          auth: 'src/services/authService.ts',
        },
        output: { entryFileNames: '[name].mjs', chunkFileNames: '[name]-[hash].mjs' },
      },
    },
  })
  const load = (name) => import(pathToFileURL(join(output, name + '.mjs')))
  ;({ apiRequest } = await load('api'))
  session = await load('session')
  ;({ authService } = await load('auth'))
  browser.addEventListener(session.sessionEnded, () => ended++)
})

beforeEach(() => {
  backing.clear()
  calls = []
  ended = 0
})

after(async () => { if (output) await rm(output, { recursive: true, force: true }) })

test('concurrent requests use one refresh and receive the rotated token pair', async () => {
  session.saveSession({ token: 'access-old', refreshToken: 'refresh-old', expiresAt: expiredAt })
  respondWith(({ path, body, authorization }) => {
    if (path.endsWith('/auth/refresh')) {
      assert.equal(authorization, null)
      assert.deepEqual(body, { refreshToken: 'refresh-old' })
      return Response.json(pair)
    }
    assert.equal(authorization, 'Bearer access-new')
    return Response.json(account)
  })

  const responses = await Promise.all([apiRequest('member/'), apiRequest('member/families')])

  assert.deepEqual(responses.map(({ body }) => body), [account, account])
  assert.equal(calls.filter(({ path }) => path.endsWith('/auth/refresh')).length, 1)
  assert.equal(session.readSession().refreshToken, pair.refreshToken)
})

test('a protected request is repeated once after the server rejects an access token', async () => {
  session.saveSession({ token: 'access-rejected', refreshToken: 'refresh-old', expiresAt })
  respondWith(({ path, authorization }) => {
    if (path.endsWith('/auth/refresh')) return Response.json(pair)
    if (authorization === 'Bearer access-rejected') return new Response(null, { status: 401 })
    return Response.json(account)
  })

  const result = await apiRequest('member/')

  assert.deepEqual(result.body, account)
  assert.deepEqual(calls.map(({ authorization }) => authorization), ['Bearer access-rejected', null, 'Bearer access-new'])
})

test('an expired refresh token ends the session without calling the protected endpoint', async () => {
  session.saveSession({ token: 'access-old', refreshToken: 'refresh-old', expiresAt: expiredAt })
  respondWith(() => new Response(null, { status: 401 }))

  await assert.rejects(apiRequest('member/'), { status: 401 })

  assert.equal(calls.length, 1)
  assert.equal(session.readSession(), null)
  assert.equal(ended, 1)
})

test('a refresh service outage preserves the session for a later retry', async () => {
  session.saveSession({ token: 'access-old', refreshToken: 'refresh-old', expiresAt: expiredAt })
  respondWith(() => new Response(null, { status: 503 }))

  await assert.rejects(apiRequest('member/'), { status: 503 })

  assert.equal(session.readSession().refreshToken, 'refresh-old')
  assert.equal(ended, 0)
})

test('Google code exchange sends the popup header and stores CoHab tokens', async () => {
  respondWith(() => Response.json(pair))

  await authService.google('google-code')

  assert.equal(calls[0].path, '/api/v1/auth/google')
  assert.equal(calls[0].headers.get('X-Requested-With'), 'XMLHttpRequest')
  assert.equal(calls[0].authorization, null)
  assert.deepEqual(calls[0].body, { code: 'google-code' })
  assert.equal(session.readSession().refreshToken, pair.refreshToken)
})
