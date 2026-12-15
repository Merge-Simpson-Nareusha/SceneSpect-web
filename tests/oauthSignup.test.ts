import assert from 'node:assert/strict'
import test from 'node:test'
import { runnerImport } from 'vite'

const { module: oauth } = await runnerImport<typeof import('../src/services/oauth.ts')>(
  '/src/services/oauth.ts',
  { configFile: false, envDir: false },
)

test('가입 충돌 종류를 유지하고 계정 연결을 자동으로 시작하지 않는다', async (t) => {
  t.mock.method(console, 'error', () => {})
  for (const code of ['OAUTH_EMAIL_IN_USE', 'OAUTH_ALREADY_LINKED', undefined]) {
    const requests: string[] = []
    const mock = t.mock.method(globalThis, 'fetch', async (path: string) => {
      requests.push(path)
      return Response.json({ code, error: '가입 정보 충돌' }, { status: 409 })
    })
    await assert.rejects(
      oauth.completeOAuthSignup({ oauthSessionId: 'sample', nickname: 'sample', consents: [] }),
      { status: 409, code },
    )
    assert.deepEqual(requests, ['/api/v1/auth/oauth/complete'])
    mock.mock.restore()
  }
})

test('연결 요청은 로그인한 사용자로 전송하고 Google 인증 주소만 연다', async (t) => {
  const destinations: string[] = []
  const browser = Object.getOwnPropertyDescriptor(globalThis, 'window')
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { location: { assign: (url: string) => destinations.push(url) } },
  })
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: { getItem: () => null },
  })
  t.after(() => {
    if (browser) Object.defineProperty(globalThis, 'window', browser)
    else Reflect.deleteProperty(globalThis, 'window')
    if (storage) Object.defineProperty(globalThis, 'sessionStorage', storage)
    else Reflect.deleteProperty(globalThis, 'sessionStorage')
  })

  let authorizationUrl = 'https://accounts.google.com.invalid/o/oauth2/v2/auth'
  t.mock.method(globalThis, 'fetch', async (path: string, options: RequestInit) => {
    if (path.endsWith('/refresh')) return Response.json({ accessToken: 'sample' })
    assert.equal(path, '/api/v1/auth/oauth/google/link/start')
    assert.equal(options.method, 'POST')
    assert.ok(new Headers(options.headers).has('Authorization'))
    return Response.json({ authorizationUrl })
  })
  await assert.rejects(oauth.startGoogleAccountLink(), /주소를 확인/)
  assert.deepEqual(destinations, [])
  authorizationUrl = 'https://accounts.google.com/o/oauth2/v2/auth'
  await oauth.startGoogleAccountLink()
  assert.deepEqual(destinations, [authorizationUrl])
})
