import { useEffect } from 'react'
import './displayTheme.css'
import { getCachedUser, profileChangedEvent } from '../../services/auth'

export default function DisplayThemeSync() {
  useEffect(() => {
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => {
      const theme = getCachedUser()?.displayTheme?.toUpperCase()
      document.documentElement.dataset.colorScheme =
        theme === 'DARK' || (theme === 'SYSTEM' && systemTheme.matches) ? 'dark' : 'light'
    }
    sync()
    window.addEventListener(profileChangedEvent, sync)
    systemTheme.addEventListener('change', sync)
    return () => {
      window.removeEventListener(profileChangedEvent, sync)
      systemTheme.removeEventListener('change', sync)
      delete document.documentElement.dataset.colorScheme
    }
  }, [])
  return null
}
