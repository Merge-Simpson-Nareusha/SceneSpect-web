import { lazy, Suspense, useCallback, useLayoutEffect, useState, type ReactNode } from 'react'
import { TutorialContext, type TutorialStep } from './tutorialContext'
import TutorialDialog from './TutorialDialog'
import { teamTutorialSteps } from './tutorialSteps'

const TutorialExample = lazy(() => import('./TutorialExample'))

export default function TutorialProvider({ children }: { children: ReactNode }) {
  const [tour, setTour] = useState<{ steps: readonly TutorialStep[]; index: number } | null>(null)
  const openTutorial = useCallback((steps = teamTutorialSteps) => setTour({ steps, index: 0 }), [])
  const exampleScreen = tour?.steps[tour.index].screen

  useLayoutEffect(() => {
    if (exampleScreen) window.scrollTo(0, 0)
  }, [exampleScreen])

  return (
    <TutorialContext value={openTutorial}>
      <div className={exampleScreen ? 'hidden' : 'contents'}>{children}</div>
      {exampleScreen && (
        <Suspense fallback={null}>
          <TutorialExample screen={exampleScreen} />
        </Suspense>
      )}
      {tour && (
        <TutorialDialog
          steps={tour.steps}
          stepIndex={tour.index}
          onStepChange={(index) => setTour({ ...tour, index })}
          onClose={() => setTour(null)}
        />
      )}
    </TutorialContext>
  )
}
