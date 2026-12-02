import { useEffect, useState } from 'react'
import { ApiError } from '../services/api'
import {
  clearCachedUser,
  getCachedUser,
  getCurrentUser,
  logout,
  type AuthUser,
} from '../services/auth'

/** Keeps public page navigation in sync with the current authenticated session. */
export function useNavigationAuth() {
  const [user, setUser] = useState<AuthUser | null>(() => getCachedUser())
  const [ready, setReady] = useState(() => Boolean(getCachedUser()))

  useEffect(() => {
    let active = true

    void getCurrentUser().then(
      (currentUser) => {
        if (!active) return
        setUser(currentUser)
        setReady(true)
      },
      (error: unknown) => {
        if (!active) return
        if (error instanceof ApiError && error.status === 401) {
          clearCachedUser()
          setUser(null)
        }
        setReady(true)
      },
    )

    return () => {
      active = false
    }
  }, [])

  const signOut = async () => {
    await logout()
    setUser(null)
  }

  return { user, ready, signOut }
}
