import { useEffect, useState, type RefObject } from 'react'
import { commonStyles } from '../common/styles'
import PositionIcon from './PositionIcon'

type ReviewPlayerControlsProps = {
  videoRef: RefObject<HTMLVideoElement | null>
  playing: boolean
  fullscreen: boolean
  pickingPosition: boolean
  positionsVisible: boolean
  timeLabel: string
  onPlayback: () => void
  onFullscreen: () => void
  onTogglePositions: () => void
}

const playbackRates = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]

const controlButton = `flex size-7 shrink-0 items-center justify-center rounded-[5px] text-white hover:bg-[var(--theme-surface,#fff)]/10 ${commonStyles.focus}`

export default function ReviewPlayerControls({
  videoRef,
  playing,
  fullscreen,
  pickingPosition,
  positionsVisible,
  timeLabel,
  onPlayback,
  onFullscreen,
  onTogglePositions,
}: ReviewPlayerControlsProps) {
  const [volume, setVolume] = useState(1)
  const [muted, setMuted] = useState(false)
  const [rate, setRate] = useState(1)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const syncVolume = () => {
      setVolume(video.volume)
      setMuted(video.muted)
    }
    const syncRate = () => setRate(video.playbackRate)
    video.addEventListener('volumechange', syncVolume)
    video.addEventListener('ratechange', syncRate)
    return () => {
      video.removeEventListener('volumechange', syncVolume)
      video.removeEventListener('ratechange', syncRate)
    }
  }, [videoRef])

  const silent = muted || volume === 0
  const positionLabel = positionsVisible ? '좌표 숨기기' : '좌표 표시'

  return (
    <div className="flex min-h-[48px] items-center justify-between gap-1 pb-1 text-[12px] sm:gap-3">
      <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
        <button
          type="button"
          onClick={onPlayback}
          disabled={pickingPosition}
          aria-label={playing ? '영상 일시정지' : '영상 재생'}
          className={`${controlButton} disabled:opacity-50`}
        >
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="size-[19px]">
            {playing ? (
              <path d="M5 3h3v14H5zM12 3h3v14h-3z" />
            ) : (
              <path d="M6 3.4c0-.4.4-.6.7-.4l10 6.6a.5.5 0 0 1 0 .8l-10 6.6a.5.5 0 0 1-.7-.4z" />
            )}
          </svg>
        </button>

        <div className="flex min-w-0 items-center gap-1">
          <button
            type="button"
            aria-label={silent ? '음소거 해제' : '음소거'}
            onClick={() => {
              const video = videoRef.current
              if (!video) return
              if (video.volume === 0) video.volume = 0.5
              video.muted = !silent
            }}
            className={controlButton}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-[19px]"
            >
              <path d="M10 3.5 5.5 7H3v6h2.5l4.5 3.5z" />
              {silent ? (
                <path d="m13 8 4 4m0-4-4 4" />
              ) : (
                <path d="M13 7.5a3.5 3.5 0 0 1 0 5m2-7a6.3 6.3 0 0 1 0 9" />
              )}
            </svg>
          </button>
          <input
            type="range"
            aria-label="음량 조절"
            min={0}
            max={1}
            step={0.05}
            value={silent ? 0 : volume}
            onChange={(event) => {
              const video = videoRef.current
              if (!video) return
              video.volume = Number(event.target.value)
              video.muted = false
            }}
            className={`h-5 w-[30px] min-w-0 cursor-pointer accent-[var(--theme-focus,#2563eb)] sm:w-[58px] ${commonStyles.focus}`}
          />
        </div>
        <span className="shrink-0 whitespace-nowrap text-[#e2e6ee] tabular-nums">{timeLabel}</span>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
        <select
          aria-label="재생 속도"
          value={rate}
          onChange={(event) => {
            if (videoRef.current) videoRef.current.playbackRate = Number(event.target.value)
          }}
          className={`h-7 w-[38px] cursor-pointer appearance-none rounded-[5px] bg-transparent text-center font-medium text-white tabular-nums hover:bg-[var(--theme-surface,#fff)]/10 ${commonStyles.focus}`}
        >
          {playbackRates.map((speed) => (
            <option key={speed} value={speed} className="bg-[#131923]">
              {speed}×
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-label={positionLabel}
          aria-pressed={positionsVisible}
          title={positionLabel}
          onClick={onTogglePositions}
          className={`${controlButton} aria-pressed:bg-[var(--theme-focus,#2563eb)]`}
        >
          <PositionIcon className="size-[19px]" />
        </button>
        <button
          type="button"
          onClick={onFullscreen}
          aria-label={fullscreen ? '전체 화면 종료' : '전체 화면으로 보기'}
          title={fullscreen ? '전체 화면 종료' : '전체 화면으로 보기'}
          className={controlButton}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-[19px]"
          >
            <path
              d={
                fullscreen
                  ? 'M3 7h4V3m6 0v4h4M3 13h4v4m6 0v-4h4'
                  : 'M7 3H3v4m10-4h4v4M3 13v4h4m10-4v4h-4'
              }
            />
          </svg>
        </button>
      </div>
    </div>
  )
}
