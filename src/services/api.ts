import { resolveMediaResourceUrl } from './mediaUrl'

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type ApiRequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown
  authenticated?: boolean
  retryAuthentication?: boolean
}

type FetchOptions = Omit<RequestInit, 'body'> & { body?: unknown }

type TokenResponse = { accessToken: string }

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')
const MEDIA_BASE_URL = (import.meta.env.VITE_MEDIA_BASE_URL ?? API_BASE_URL).replace(/\/+$/, '')
export const API_ROOT = import.meta.env.DEV ? '/api' : `${API_BASE_URL}/api`
const SIGNED_OUT_KEY = 'scenespect.signedOut'
const SESSION_PATHS = new Set([
  '/v1/auth/login',
  '/v1/auth/signup/terms',
  '/v1/auth/token/refresh',
  '/v1/auth/logout',
  '/v1/auth/oauth/complete',
  '/v1/auth/oauth/complete/email/send',
  '/v1/auth/oauth/complete/email/verify',
])
let accessToken: string | null = null
let refreshRequest: Promise<string | null> | null = null
let sessionVersion = 0

export function resolveApiResourceUrl(url: string) {
  const baseUrl = MEDIA_BASE_URL || window.location.origin
  return resolveMediaResourceUrl(url, baseUrl)
}

function getApiUrl(path: string) {
  const suffix = path.startsWith('/api/') ? path.slice(4) : path.startsWith('/') ? path : `/${path}`
  const root = SESSION_PATHS.has(suffix) ? '/api' : API_ROOT
  return `${root}${suffix}`
}

export function setAccessToken(token: string | null) {
  sessionVersion += 1
  accessToken = token
  if (token) clearSignedOutState()
  else sessionStorage.setItem(SIGNED_OUT_KEY, '1')
}

export function clearSignedOutState() {
  sessionStorage.removeItem(SIGNED_OUT_KEY)
}

async function refreshAccessToken(): Promise<string | null> {
  if (sessionStorage.getItem(SIGNED_OUT_KEY)) return null
  if (refreshRequest) return refreshRequest

  const version = sessionVersion
  refreshRequest = (async () => {
    if (!API_BASE_URL && !import.meta.env.DEV) {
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
    if (!response.ok) throw new ApiError(await parseError(response), response.status)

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
  try {
    const body = (await response.json()) as { error?: string; message?: string }
    return body.error ?? body.message ?? `요청에 실패했습니다. (${response.status})`
  } catch {
    return `요청에 실패했습니다. (${response.status})`
  }
}

async function sendRequest(path: string, options: FetchOptions, token?: string | null) {
  const { body, headers, ...requestOptions } = options
  const requestHeaders = new Headers(headers)
  requestHeaders.set('Accept', 'application/json')

  let requestBody: BodyInit | null | undefined
  if (body instanceof FormData || body instanceof Blob || typeof body === 'string') {
    requestBody = body
  } else if (body !== undefined) {
    requestHeaders.set('Content-Type', 'application/json')
    requestBody = JSON.stringify(body)
  }

  if (token) requestHeaders.set('Authorization', `Bearer ${token}`)

  return fetch(getApiUrl(path), {
    ...requestOptions,
    headers: requestHeaders,
    body: requestBody,
    credentials: 'include',
  })
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { authenticated = true, retryAuthentication = true, ...fetchOptions } = options
  if (!API_BASE_URL && !import.meta.env.DEV) {
    throw new ApiError('API 주소가 설정되지 않았습니다.', 0)
  }

  const version = sessionVersion
  const ensureSession = () => {
    if (authenticated && (version !== sessionVersion || sessionStorage.getItem(SIGNED_OUT_KEY))) {
      throw new ApiError('로그인이 필요합니다.', 401)
    }
  }
  ensureSession()
  const token = authenticated ? (accessToken ?? (await refreshAccessToken())) : null
  ensureSession()
  if (authenticated && !token) throw new ApiError('로그인이 필요합니다.', 401)

  try {
    let response = await sendRequest(path, fetchOptions, token)
    if (response.status === 401 && authenticated && retryAuthentication) {
      ensureSession()
      const refreshedToken = await refreshAccessToken()
      ensureSession()
      if (refreshedToken) response = await sendRequest(path, fetchOptions, refreshedToken)
    }

    if (!response.ok) throw new ApiError(await parseError(response), response.status)
    ensureSession()
    if (response.status === 204) return undefined as T
    const result = (await response.json()) as T
    ensureSession()
    return result
  } catch (error) {
    if (fetchOptions.signal?.aborted) throw error
    console.error(`[API] ${options.method ?? 'GET'} ${path} 요청 실패`, error)
    if (error instanceof ApiError) throw error
    throw new ApiError('서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.', 0)
  }
}

export function getApiErrorMessage(error: unknown, fallback: string) {
  if (!(error instanceof ApiError))
    return error instanceof Error ? error.message || fallback : fallback
  if (error.status === 401) return '로그인이 만료되었습니다. 다시 로그인해 주세요.'
  if (error.status === 403) return '이 작업을 수행할 권한이 없습니다.'
  if (error.status === 409) return '이미 사용 중인 팀 이름입니다.'
  if (error.status === 0) return fallback
  return error.message || fallback
}
