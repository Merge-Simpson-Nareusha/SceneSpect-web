import { createContext, useContext } from 'react'

export type TutorialStep = {
  screen?: 'projects' | 'review'
  target: string
  fallbackTarget?: string
  title: string
  description: string
}

export const TutorialContext = createContext<((steps?: readonly TutorialStep[]) => void) | null>(
  null,
)

export function useOpenTutorial() {
  const openTutorial = useContext(TutorialContext)
  if (!openTutorial) throw new Error('TutorialProvider is missing')
  return openTutorial
}
