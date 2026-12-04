import { apiRequest, clearSignedOutState } from './api'
import { persistAuthenticatedUser, type AuthUser, type SignupTerm } from './auth'

export type OAuthProvider = 'google' | 'kakao' | 'x' | 'apple'

type OAuthSignupCompleteResponse = {
  accessToken: string
  tokenType: 'Bearer'
  expiresIn: number
  user: AuthUser
}

export function startOAuth(provider: OAuthProvider) {
  clearSignedOutState()
  window.location.assign(`/api/v1/auth/oauth/${provider}/start`)
}

export function getOAuthSignupTerms() {
  return apiRequest<{ terms: SignupTerm[] }>('/api/v1/auth/signup/terms', {
    authenticated: false,
  })
}

export function sendOAuthVerificationCode(oauthSessionId: string, email: string) {
  return apiRequest<{ expiresIn: number; resendAfter: number }>(
    '/api/v1/auth/oauth/complete/email/send',
    {
      method: 'POST',
      authenticated: false,
      body: { oauthSessionId, email },
    },
  )
}

export function verifyOAuthEmail(oauthSessionId: string, code: string) {
  return apiRequest<{ verified: boolean }>('/api/v1/auth/oauth/complete/email/verify', {
    method: 'POST',
    authenticated: false,
    body: { oauthSessionId, code },
  })
}

export async function completeOAuthSignup(input: {
  oauthSessionId: string
  nickname: string
  consents: { termId: string; accepted: boolean }[]
}) {
  const response = await apiRequest<OAuthSignupCompleteResponse>('/api/v1/auth/oauth/complete', {
    method: 'POST',
    authenticated: false,
    body: input,
  })
  persistAuthenticatedUser(response.accessToken, response.user)
  return response.user
}
