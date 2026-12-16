import { useState, type ReactNode, type RefObject } from 'react'
import { commonStyles } from '../common/styles'
import IssuePositionOverlay from './IssuePositionOverlay'
import ReviewPlayerControls from './ReviewPlayerControls'
import playerStyles from './ReviewPlayer.module.css'
import { formatTime } from './formatTime'
import { isCommentAtTime, isCommentPosition } from './issuePositions'
import type { ReviewIssue } from '../../pages/ProjectWorkPage'
import type { CommentPosition } from '../../services/projectIssues'

type ReviewVideoProps = {
  url: string
  videoRef: RefObject<HTMLVideoElement | null>
  frame: { width: number; height: number } | null
  duration: number
  issues: ReviewIssue[]
  selectedIssueId: string | null
  avatarFor: (userId: string) => string | undefined
  pickingPosition: boolean
  positionsVisible: boolean
  positionSelection: { time: number; position: CommentPosition } | null
  isPlayerFullscreen: boolean
  onMetadata: (video: HTMLVideoElement) => void
  onError: () => void
  onPick: (time: number, position: CommentPosition) => void
  onSelect: (id: string) => void
  onPlayback: () => void
  onFullscreen: () => void
  onTogglePositions: () => void
  markers: ReactNode
}

export default function ReviewVideo({
  url,
  videoRef,
  frame,
  duration,
  issues,
  selectedIssueId,
  avatarFor,
  pickingPosition,
  positionsVisible,
  positionSelection,
  isPlayerFullscreen,
  onMetadata,
  onError,
  onPick,
  onSelect,
  onPlayback,
  onFullscreen,
  onTogglePositions,
  markers,
}: ReviewVideoProps) {
  const [currentTime, setCurrentTime] = useState(0)
  const [playing, setPlaying] = useState(false)

  const seekTo = (time: number) => {
    if (!videoRef.current) return
    videoRef.current.currentTime = time
    setCurrentTime(time)
  }

  const visiblePositionIssues = positionsVisible
    ? issues.flatMap((issue) =>
        issue.time !== null &&
        isCommentAtTime(issue.time, currentTime) &&
        isCommentPosition(issue.position)
          ? [{ ...issue, position: issue.position, timeLabel: formatTime(issue.time) }]
          : [],
      )
    : []
  const playedPercent =
    duration > 0 && Number.isFinite(duration)
      ? Math.min(100, Math.max(0, (currentTime / duration) * 100))
      : 0

  return (
    <>
      <div
        className={`${playerStyles.viewport} relative flex aspect-video w-full items-center justify-center`}
        style={frame ? { aspectRatio: `${frame.width} / ${frame.height}` } : undefined}
      >
        <video
          ref={videoRef}
          src={url}
          playsInline
          preload="metadata"
          className="absolute inset-0 h-full w-full object-contain"
          onLoadedMetadata={(event) => onMetadata(event.currentTarget)}
          onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onError={onError}
        >
          브라우저에서 영상을 재생할 수 없습니다.
        </video>
        <IssuePositionOverlay
          frame={frame}
          issues={visiblePositionIssues}
          avatarFor={avatarFor}
          selectedId={selectedIssueId}
          picking={pickingPosition}
          draftPosition={
            positionSelection && isCommentAtTime(positionSelection.time, currentTime)
              ? positionSelection.position
              : null
          }
          onPick={(position) => onPick(videoRef.current?.currentTime ?? currentTime, position)}
          onSelect={onSelect}
        />
      </div>
      <div className="pt-2">
        <div data-tutorial="review-timeline" className="relative mx-5 flex h-[25px] items-end">
          <input
            type="range"
            min={0}
            max={duration || 1}
            step="any"
            value={currentTime}
            disabled={!duration}
            onChange={(event) => seekTo(Number(event.target.value))}
            aria-label="영상 재생 위치"
            style={{
              background: `linear-gradient(to right, #2563eb ${playedPercent}%, #566070 ${playedPercent}%)`,
            }}
            className={`h-[9px] w-full cursor-pointer appearance-none rounded-[2px] disabled:cursor-not-allowed [&::-moz-range-thumb]:size-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[#2563eb] [&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#2563eb] ${commonStyles.focus}`}
          />
          {markers}
        </div>
        <div className="mt-[12px] px-3 sm:px-4">
          <ReviewPlayerControls
            videoRef={videoRef}
            playing={playing}
            fullscreen={isPlayerFullscreen}
            pickingPosition={pickingPosition}
            positionsVisible={positionsVisible}
            timeLabel={`${formatTime(currentTime)} / ${formatTime(duration)}`}
            onPlayback={onPlayback}
            onFullscreen={onFullscreen}
            onTogglePositions={onTogglePositions}
          />
        </div>
      </div>
    </>
  )
}
