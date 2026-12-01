const storageKey = 'scenespect.pendingTeamInvitation'
export const teamInvitationPath = '/teams/invite'

export function isTeamInvitationToken(token: string) {
  return /^[A-Za-z0-9_-]{43}$/.test(token)
}

export function getPendingTeamInvitation() {
  return sessionStorage.getItem(storageKey)
}

export function savePendingTeamInvitation(token: string) {
  sessionStorage.setItem(storageKey, token)
}

export function clearPendingTeamInvitation() {
  sessionStorage.removeItem(storageKey)
}
