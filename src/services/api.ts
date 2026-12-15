import { resolveMediaResourceUrl } from './mediaUrl'
import { isTailnetHost } from './apiOrigin'
import { ApiError } from './errors'
export { ApiError, getApiErrorKind, getApiErrorMessage, getApiErrorStatus } from './errors'

type ApiRequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown
  authenticated?: boolean
  retryAuthentication?: boolean
  sameOrigin?: boolean
}

type FetchOptions = Omit<RequestInit, 'body'> & { body?: unknown }

type TokenResponse = { accessToken: string }

// tailnet 접속은 웹 nginx가 /api, /media를 백엔드로 직접 전달하므로 같은 출처를 사용합니다.
const SAME_ORIGIN_API = typeof window !== 'undefined' && isTailnetHost(window.location.hostname)
const API_BASE_URL = SAME_ORIGIN_API
  ? ''
  : (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')
const MEDIA_BASE_URL = SAME_ORIGIN_API
  ? ''
  : (import.meta.env.VITE_MEDIA_BASE_URL ?? API_BASE_URL).replace(/\/+$/, '')
const API_CONFIGURED = Boolean(API_BASE_URL) || SAME_ORIGIN_API || import.meta.env.DEV
export const API_ROOT = import.meta.env.DEV || SAME_ORIGIN_API ? '/api' : `${API_BASE_URL}/api`
const SIGNED_OUT_KEY = 'scenespect.signedOut'
const SESSION_PATHS = new Set([
  '/v1/auth/login',
  '/v1/auth/signup/terms',
  '/v1/auth/token/refresh',
  '/v1/auth/logout',
  '/v1/auth/me',
  '/v1/auth/oauth/complete',
  '/v1/auth/oauth/complete/email/send',
  '/v1/auth/oauth/complete/email/verify',
])
let accessToken: string | null = null
let refreshRequest: Promise<string | null> | null = null
let sessionVersion = 0
let sessionController = new AbortController()

export function getSessionSignal() {
  return sessionController.signal
}

export function resolveApiResourceUrl(url: string) {
  const baseUrl = MEDIA_BASE_URL || window.location.origin
  return resolveMediaResourceUrl(url, baseUrl)
}

function getApiUrl(path: string, sameOrigin = false) {
  const suffix = path.startsWith('/api/') ? path.slice(4) : path.startsWith('/') ? path : `/${path}`
  const root = sameOrigin || SESSION_PATHS.has(suffix) ? '/api' : API_ROOT
  return `${root}${suffix}`
}

export function setAccessToken(token: string | null) {
  sessionVersion += 1
  accessToken = token
  if (token) clearSignedOutState()
  else sessionStorage.setItem(SIGNED_OUT_KEY, '1')
  const previousSession = sessionController
  sessionController = new AbortController()
  previousSession.abort()
}

export function clearSignedOutState() {
  sessionStorage.removeItem(SIGNED_OUT_KEY)
}

async function refreshAccessToken(): Promise<string | null> {
  if (sessionStorage.getItem(SIGNED_OUT_KEY)) return null
  if (refreshRequest) return refreshRequest

  const version = sessionVersion
  refreshRequest = (async () => {
    if (!API_CONFIGURED) {
      throw new ApiError('API 주소가 설정되지 않았습니다.', 0)
    }

    let response: Response
    try {
      response = await fetch(getApiUrl('/api/v1/auth/token/refresh'), {
        method: 'POST',
        credentials: 'include',
        headers: { Accept: 'application/json' },
      })
    } catch {
      throw new ApiError('서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.', 0)
    }

    if (response.status === 401) {
      if (version === sessionVersion) accessToken = null
      return null
    }
    if (!response.ok) throw await parseError(response)

    const body = (await response.json()) as TokenResponse
    if (version !== sessionVersion) return null
    accessToken = body.accessToken
    return accessToken
  })()

  try {
    return await refreshRequest
  } finally {
    refreshRequest = null
  }
}

async function parseError(response: Response) {
  const fallback = `요청에 실패했습니다. (${response.status})`
  try {
    const body = (await response.json()) as { error?: string; message?: string; code?: string }
    return new ApiError(body.error ?? body.message ?? fallback, response.status, {
      code: typeof body.code === 'string' ? body.code : undefined,
    })
  } catch {
    return new ApiError(fallback, response.status)
  }
}

async function sendRequest(url: string, options: FetchOptions, token?: string | null) {
  const { body, headers, ...requestOptions } = options
  const requestHeaders = new Headers(headers)
  if (!requestHeaders.has('Accept')) requestHeaders.set('Accept', 'application/json')

  let requestBody: BodyInit | null | undefined
  if (body instanceof FormData || body instanceof Blob || typeof body === 'string') {
    requestBody = body
  } else if (body !== undefined) {
    requestHeaders.set('Content-Type', 'application/json')
    requestBody = JSON.stringify(body)
  }

  if (token) requestHeaders.set('Authorization', `Bearer ${token}`)

  return fetch(url, {
    ...requestOptions,
    headers: requestHeaders,
    body: requestBody,
    credentials: 'include',
  })
}

async function request<T>(
  path: string,
  options: ApiRequestOptions,
  readResponse: (response: Response) => Promise<T>,
): Promise<T> {
  const {
    authenticated = true,
    retryAuthentication = true,
    sameOrigin = false,
    ...fetchOptions
  } = options
  const url = getApiUrl(path, sameOrigin)
  if (!API_CONFIGURED) {
    throw new ApiError('API 주소가 설정되지 않았습니다.', 0)
  }

  const version = sessionVersion
  const ensureSession = () => {
    if (authenticated && (version !== sessionVersion || sessionStorage.getItem(SIGNED_OUT_KEY))) {
      throw new ApiError('로그인이 필요합니다.', 401)
    }
  }
  fetchOptions.signal?.throwIfAborted()
  ensureSession()
  const token = authenticated ? (accessToken ?? (await refreshAccessToken())) : null
  fetchOptions.signal?.throwIfAborted()
  ensureSession()
  if (authenticated && !token) throw new ApiError('로그인이 필요합니다.', 401)

  try {
    let response = await sendRequest(url, fetchOptions, token)
    if (response.status === 401 && authenticated && retryAuthentication) {
      ensureSession()
      const refreshedToken = await refreshAccessToken()
      ensureSession()
      if (refreshedToken) response = await sendRequest(url, fetchOptions, refreshedToken)
    }

    if (!response.ok) throw await parseError(response)
    ensureSession()
    if (response.status === 204) return undefined as T
    const result = await readResponse(response)
    ensureSession()
    return result
  } catch (error) {
    if (fetchOptions.signal?.aborted) throw error
    console.error(`[API] ${options.method ?? 'GET'} ${path} 요청 실패`, error)
    if (error instanceof ApiError) throw error
    throw new ApiError('서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.', 0)
  }
}

export function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  return request<T>(path, options, (response) => response.json())
}

export function apiFileRequest(path: string, options: ApiRequestOptions) {
  return request(path, options, async (response) => ({
    blob: await response.blob(),
    contentDisposition: response.headers.get('Content-Disposition'),
  }))
}
