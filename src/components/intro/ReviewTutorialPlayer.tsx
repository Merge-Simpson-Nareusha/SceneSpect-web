import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState, type SyntheticEvent } from 'react'
import monitorFrame from '../../assets/intro/monitor-frame.svg'
import teamCreateFirstFrame from '../../assets/intro/team-create-first-frame.webp'
import ReviewTutorialAppIcon from './ReviewTutorialAppIcon'
import ReviewTutorialDock from './ReviewTutorialDock'
import { IntroPricingHeading } from './IntroPricing'

const TUTORIALS = [
  {
    label: '팀 만들기',
    file: '01-team-create.mp4',
    icon: 'team',
  },
  {
    label: '프로젝트 만들기',
    file: '02-project-create.mp4',
    icon: 'project',
  },
  {
    label: '프로젝트 설명',
    file: '03-project-inside.mp4',
    icon: 'guide',
  },
] as const
const PLAYBACK_ERROR = '영상을 재생할 수 없어요. 다시 시도해 주세요.'
const DOCK_REVEAL_DURATION = 800

type Tutorial = (typeof TUTORIALS)[number]
export type ReviewTutorialStage = 'inactive' | 'approaching' | 'active'

const getTutorialSource = (tutorial: Tutorial) => `${import.meta.env.BASE_URL}tutorial-videos/${tutorial.file}`

export default function ReviewTutorialPlayer({
  stage,
  loadPreview,
}: {
  stage: ReviewTutorialStage
  loadPreview: boolean
}) {
  const preview = loadPreview ? teamCreateFirstFrame : undefined
  const dockVisible = stage === 'active'
  const displayRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const videoId = useId()
  const [selectedTutorial, setSelectedTutorial] = useState<Tutorial | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackError, setPlaybackError] = useState('')
  const activeTutorial = selectedTutorial ?? TUTORIALS[0]
  const playbackLabel = isPlaying ? '일시정지' : '재생'
  const startFirstTutorial = useEffectEvent(() => playTutorial(TUTORIALS[0], true))

  useLayoutEffect(() => {
    const video = videoRef.current
    if (!video) return

    if (stage === 'active') {
      startFirstTutorial()
    } else {
      video.pause()
      if (stage === 'approaching') {
        const firstSource = getTutorialSource(TUTORIALS[0])
        if (video.getAttribute('src') !== firstSource) video.src = firstSource
      }
    }
  }, [stage])

  useEffect(() => {
    const display = displayRef.current
    if (!dockVisible || !display) return

    display.setAttribute('data-dock-revealing', '')
    const finishReveal = () => display.removeAttribute('data-dock-revealing')
    const revealTimer = window.setTimeout(finishReveal, DOCK_REVEAL_DURATION)

    const syncPointer = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') {
        if (event.type === 'pointerdown') display.removeAttribute('data-dock-pointer-outside')
        return
      }

      const { left, right, top, bottom } = display.getBoundingClientRect()
      const { clientX, clientY } = event
      display.toggleAttribute(
        'data-dock-pointer-outside',
        clientX < left || clientX >= right || clientY < top || clientY >= bottom,
      )
    }

    const hideOnPageLeave = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') display.setAttribute('data-dock-pointer-outside', '')
    }

    window.addEventListener('pointermove', syncPointer, { passive: true })
    window.addEventListener('pointerdown', syncPointer, { passive: true })
    document.documentElement.addEventListener('pointerleave', hideOnPageLeave)
    return () => {
      window.clearTimeout(revealTimer)
      finishReveal()
      window.removeEventListener('pointermove', syncPointer)
      window.removeEventListener('pointerdown', syncPointer)
      document.documentElement.removeEventListener('pointerleave', hideOnPageLeave)
      display.removeAttribute('data-dock-pointer-outside')
    }
  }, [dockVisible])

  function playTutorial(tutorial: Tutorial, autoplay = false) {
    const video = videoRef.current
    if (!video) return

    const source = getTutorialSource(tutorial)
    setPlaybackError('')
    setSelectedTutorial(tutorial)
    if (video.getAttribute('src') !== source) {
      video.src = source
    } else if (video.error) {
      video.load()
    }
    if (video.ended || (autoplay && video.currentTime > 0)) video.currentTime = 0

    void video.play().catch((error: unknown) => {
      if (error instanceof DOMException && (error.name === 'AbortError' || (autoplay && error.name === 'NotAllowedError'))) return
      if (video.getAttribute('src') === source) setPlaybackError(PLAYBACK_ERROR)
    })
  }

  function togglePlayback() {
    const video = videoRef.current
    if (video && !video.paused && !video.ended) video.pause()
    else playTutorial(activeTutorial)
  }

  function syncPlayback({ currentTarget }: SyntheticEvent<HTMLVideoElement>) {
    setIsPlaying(!currentTarget.paused && !currentTarget.ended)
  }

  return (
    <div className="intro-review__workspace-monitor">
      <div ref={displayRef} className="intro-review__workspace-display">
        <img
          className="intro-review__workspace-screen"
          src={preview}
          alt={dockVisible ? '' : '팀 생성 전 SceneSpect 내 팀 화면'}
          width={1280}
          height={720}
          decoding="async"
        />
        <video
          ref={videoRef}
          id={videoId}
          className="intro-review__workspace-screen intro-review__workspace-video"
          data-visible={dockVisible || undefined}
          aria-label={`${activeTutorial.label} 영상`}
          aria-hidden={!dockVisible}
          poster={preview}
          preload={stage === 'inactive' ? 'none' : 'auto'}
          muted
          playsInline
          onPlay={syncPlayback}
          onPause={syncPlayback}
          onEnded={syncPlayback}
          onEmptied={syncPlayback}
          onError={() => setPlaybackError(PLAYBACK_ERROR)}
        />
        <ReviewTutorialDock
          visible={dockVisible}
          videoId={videoId}
          error={playbackError}
          apps={TUTORIALS.map((tutorial) => ({
            id: tutorial.file,
            label: tutorial.label,
            active: activeTutorial === tutorial,
            onActivate: () => playTutorial(tutorial),
            icon: <ReviewTutorialAppIcon kind={tutorial.icon} />,
          }))}
          playback={{
            id: 'playback',
            label: playbackLabel,
            onActivate: togglePlayback,
            icon: <ReviewTutorialAppIcon kind="playback" isPlaying={isPlaying} />,
          }}
        />
        <div className="intro-review__workspace-window" data-workspace-window aria-hidden="true">
          <IntroPricingHeading preview />
        </div>
      </div>
      <img
        className="intro-review__workspace-monitor-frame"
        src={monitorFrame}
        alt=""
        width={864}
        height={728}
        loading="lazy"
      />
    </div>
  )
}
