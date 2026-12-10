import { useLayoutEffect } from 'react'
import { matchPath, useLocation } from 'react-router'
import './displayTheme.css'
import { getCachedUser, profileChangedEvent } from '../../services/auth'

const lightModePaths = ['/', '/login', '/signup', '/signup/code', '/oauth/complete', '/about/team']

export default function DisplayThemeSync() {
  const { pathname } = useLocation()
  const forceLightMode = lightModePaths.some((path) => matchPath(path, pathname))

  useLayoutEffect(() => {
    const { dataset } = document.documentElement
    if (forceLightMode) {
      dataset.colorScheme = 'light'
      return
    }

    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => {
      const theme = getCachedUser()?.displayTheme?.toUpperCase()
      dataset.colorScheme =
        theme === 'DARK' || (theme === 'SYSTEM' && systemTheme.matches) ? 'dark' : 'light'
    }
    sync()
    window.addEventListener(profileChangedEvent, sync)
    systemTheme.addEventListener('change', sync)
    return () => {
      window.removeEventListener(profileChangedEvent, sync)
      systemTheme.removeEventListener('change', sync)
      delete dataset.colorScheme
    }
  }, [forceLightMode])
  return null
}
