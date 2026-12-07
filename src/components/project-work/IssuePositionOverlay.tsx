import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react'
import type { CommentPosition } from '../../services/projectIssues'
import { commonStyles } from '../common/styles'
import { getContainedVideoRect, groupNearbyComments, normalizeVideoPosition } from './issuePositions'
import ReviewAvatar from './ReviewAvatar'
import styles from './IssuePositionOverlay.module.css'

type Size = { width: number; height: number }

type PositionedIssue = {
  id: string
  position: CommentPosition
  title: string
  description?: string
  author: string
  ownerId: string
  timeLabel: string
}

type IssuePositionOverlayProps = {
  frame: Size | null
  issues: PositionedIssue[]
  avatarFor: (ownerId: string) => string | undefined
  selectedId: string | null
  picking: boolean
  draftPosition: CommentPosition | null
  onPick: (position: CommentPosition) => void
  onSelect: (id: string) => void
}

const center = { x: 0.5, y: 0.5 }
const keyboardOffsets: Record<string, CommentPosition> = {
  ArrowLeft: { x: -0.05, y: 0 },
  ArrowRight: { x: 0.05, y: 0 },
  ArrowUp: { x: 0, y: -0.05 },
  ArrowDown: { x: 0, y: 0.05 },
}
const clampAxis = (value: number) => Math.min(1, Math.max(0, value))
const markerSize = 24
const tailLength = 4
const popoverGap = 8
const viewportInset = 8
const maxPopoverWidth = 260

function placeMarker(
  { x, y }: CommentPosition,
  videoRect: NonNullable<ReturnType<typeof getContainedVideoRect>>,
  viewport: Size,
) {
  const anchorX = videoRect.left + videoRect.width * x
  const anchorY = videoRect.top + videoRect.height * y
  const left = Math.max(0, Math.min(anchorX - markerSize / 2, viewport.width - markerSize))
  const below = anchorY < markerSize + tailLength
  const top = below ? anchorY + tailLength : anchorY - markerSize - tailLength
  const tip = anchorX - left

  return {
    left,
    top,
    below,
    style: {
      left,
      top,
      '--marker-size': `${markerSize}px`,
      '--tail-length': `${tailLength}px`,
      '--tip': `${tip}px`,
      '--tip-base': `${Math.max(6, Math.min(tip, markerSize - 6))}px`,
    } as CSSProperties,
  }
}

function CommentPopover({
  id,
  issue,
  marker,
  viewport,
  open,
  pinned,
  avatarUrl,
}: {
  id: string
  issue: PositionedIssue
  marker: ReturnType<typeof placeMarker>
  viewport: Size
  open: boolean
  pinned: boolean
  avatarUrl?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const { title, description, author, timeLabel } = issue
  const { width, height } = viewport
  const { left, top } = marker
  const interactive = open && pinned

  useLayoutEffect(() => {
    const popover = ref.current
    if (!popover) return
    const positionPopover = () => {
      const rightStart = left + markerSize + popoverGap
      const leftEnd = left - popoverGap
      const rightSpace = width - viewportInset - rightStart
      const leftSpace = leftEnd - viewportInset

      // Measure the content before restricting it to the available side of the marker.
      popover.style.maxWidth = `${maxPopoverWidth}px`
      const naturalWidth = popover.offsetWidth
      const onRight = rightSpace >= naturalWidth || rightSpace >= leftSpace
      popover.style.maxWidth = `${Math.min(maxPopoverWidth, onRight ? rightSpace : leftSpace)}px`

      const cardWidth = popover.offsetWidth
      const cardHeight = popover.offsetHeight
      const cardLeft = onRight ? rightStart : leftEnd - cardWidth
      const centeredTop = top + (markerSize - cardHeight) / 2
      const cardTop = Math.max(
        viewportInset,
        Math.min(centeredTop, height - viewportInset - cardHeight),
      )
      popover.style.left = `${cardLeft}px`
      popover.style.top = `${cardTop}px`
      popover.style.setProperty('--start-x', `${left - cardLeft}px`)
      popover.style.setProperty('--start-y', `${top - cardTop}px`)
      popover.style.setProperty('--start-width', String(Math.min(1, markerSize / cardWidth)))
      popover.style.setProperty('--start-height', String(Math.min(1, markerSize / cardHeight)))
    }

    positionPopover()
    const observer = new ResizeObserver(positionPopover)
    observer.observe(popover)
    return () => observer.disconnect()
  }, [width, height, left, top, title, description, author, timeLabel, pinned])

  useLayoutEffect(() => {
    const popover = ref.current
    if (!popover) return
    // Resolve the collapsed style before opening a newly mounted card.
    if (!popover.hasAttribute('data-open')) void getComputedStyle(popover).transform
    popover.dataset.open = String(open)
  }, [open])

  return (
    <div
      ref={ref}
      id={id}
      role={interactive ? 'region' : undefined}
      aria-label={interactive ? '좌표 코멘트' : undefined}
      aria-hidden={!interactive}
      tabIndex={interactive ? 0 : undefined}
      data-pinned={pinned}
      className={`${styles.popover} ${commonStyles.focus}`}
    >
      <div className={styles.popoverContent}>
        <div className="mb-1 flex min-w-0 items-center gap-1.5 text-[11px] leading-4 text-[var(--theme-muted,#6b7280)]">
          <ReviewAvatar size="popover" src={avatarUrl} />
          <span className="min-w-0 truncate font-medium" title={author}>
            {author}
          </span>
          <span className="ml-auto shrink-0 tabular-nums">{timeLabel}</span>
        </div>
        <p className={`${styles.body} ${description ? 'font-medium' : ''}`}>{title}</p>
        {description && <p className={`mt-0.5 ${styles.body}`}>{description}</p>}
      </div>
    </div>
  )
}

export default function IssuePositionOverlay({
  frame,
  issues,
  avatarFor,
  selectedId,
  picking,
  draftPosition,
  onPick,
  onSelect,
}: IssuePositionOverlayProps) {
  const overlayRef = useRef<HTMLDivElement>(null)
  const pickerRef = useRef<HTMLButtonElement>(null)
  const popoverId = useId()
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [hoveredGroup, setHoveredGroup] = useState<string | null>(null)
  const [focusedGroup, setFocusedGroup] = useState<string | null>(null)
  const [pinnedId, setPinnedId] = useState<string | null>(null)
  const [lastPopover, setLastPopover] = useState<{ groupId: string; pinned: boolean } | null>(null)
  const videoRect = frame && getContainedVideoRect(size, frame)
  const canFocusPicker = Boolean(videoRect && picking)
  const markers =
    videoRect && !picking
      ? groupNearbyComments(issues, videoRect).map((group) => {
          const selectedIndex = group.findIndex(({ id }) => id === selectedId)
          const issue = group[Math.max(selectedIndex, 0)]
          return {
            groupId: group[0].id,
            count: group.length,
            selected: selectedIndex >= 0,
            issue,
            nextIssue: group[(selectedIndex + 1) % group.length],
            placement: placeMarker(issue.position, videoRect, size),
          }
        })
      : []
  const pinnedMarker = markers.find(({ issue, selected }) => selected && issue.id === pinnedId)
  const hoveredMarker = markers.find(({ groupId }) => groupId === hoveredGroup)
  const focusedMarker = markers.find(({ groupId }) => groupId === focusedGroup)
  const preview = pinnedMarker ?? hoveredMarker ?? focusedMarker
  const popoverOpen = Boolean(preview)
  const popoverPinned = Boolean(pinnedMarker)
  const previousMarker = markers.find(({ groupId }) => groupId === lastPopover?.groupId)
  const displayedPopover = preview ?? previousMarker
  const draft =
    videoRect && picking && draftPosition ? placeMarker(draftPosition, videoRect, size) : null

  if (pinnedId && !pinnedMarker) setPinnedId(null)
  if (hoveredGroup && !hoveredMarker) setHoveredGroup(null)
  if (focusedGroup && !focusedMarker) setFocusedGroup(null)
  if (
    preview &&
    (preview.groupId !== lastPopover?.groupId || popoverPinned !== lastPopover.pinned)
  ) {
    setLastPopover({ groupId: preview.groupId, pinned: popoverPinned })
  } else if (!preview && lastPopover && !previousMarker) {
    setLastPopover(null)
  }

  useLayoutEffect(() => {
    const overlay = overlayRef.current
    if (!overlay) return
    const measure = ({ width, height }: { width: number; height: number }) => {
      setSize((previous) =>
        previous.width === width && previous.height === height ? previous : { width, height },
      )
    }
    measure(overlay.getBoundingClientRect())
    const observer = new ResizeObserver(([entry]) => measure(entry.contentRect))
    observer.observe(overlay)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (canFocusPicker) pickerRef.current?.focus()
  }, [canFocusPicker])

  useEffect(() => {
    const overlay = overlayRef.current
    const viewport = overlay?.parentElement
    if (!overlay || !viewport || !popoverOpen) return

    const dismiss = () => {
      setPinnedId(null)
      setHoveredGroup(null)
      setFocusedGroup(null)
    }
    const handleVideoClick = (event: MouseEvent) => {
      if (event.target instanceof Node && !overlay.contains(event.target)) dismiss()
    }
    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented) return
      if (document.getElementById(popoverId)?.contains(document.activeElement)) {
        overlay
          .querySelector<HTMLButtonElement>('button[aria-expanded="true"]')
          ?.focus({ preventScroll: true })
      }
      dismiss()
    }
    viewport.addEventListener('click', handleVideoClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      viewport.removeEventListener('click', handleVideoClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [popoverId, popoverOpen])

  const onPickerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const offset = keyboardOffsets[event.key]
    if (!offset) return
    event.preventDefault()
    const origin = draftPosition ?? center
    onPick({ x: clampAxis(origin.x + offset.x), y: clampAxis(origin.y + offset.y) })
  }

  return (
    <div ref={overlayRef} className="pointer-events-none absolute inset-0 z-10">
      {videoRect && picking && (
        <div className="absolute" style={videoRect}>
          <button
            ref={pickerRef}
            type="button"
            aria-label="영상에서 좌표 선택"
            aria-description="방향키로 좌표를 움직이고 Enter로 선택합니다. Escape로 취소합니다."
            className="pointer-events-auto absolute inset-0 size-full cursor-crosshair focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--theme-focus,#2563eb)]"
            onKeyDown={onPickerKeyDown}
            onClick={(event) => {
              const rect = event.currentTarget.getBoundingClientRect()
              const position =
                event.detail === 0
                  ? (draftPosition ?? center)
                  : normalizeVideoPosition({ x: event.clientX, y: event.clientY }, rect)
              if (position) onPick(position)
            }}
          />
        </div>
      )}
      {draft && (
        <span
          aria-hidden="true"
          data-below={draft.below}
          className={styles.marker}
          style={draft.style}
        />
      )}
      {markers.map(({ groupId, count, selected, issue, nextIssue, placement }) => (
        <button
          type="button"
          key={groupId}
          aria-label={
            count > 1
              ? `${nextIssue.title} 선택, 이 위치 근처에 좌표 코멘트 ${count}개`
              : `${issue.title} 좌표 코멘트`
          }
          aria-description={issue.description}
          aria-pressed={selected}
          aria-expanded={pinnedMarker?.issue.id === issue.id}
          aria-controls={pinnedMarker?.issue.id === issue.id ? popoverId : undefined}
          data-below={placement.below}
          onClick={() => {
            onSelect(nextIssue.id)
            setPinnedId(nextIssue.id)
          }}
          onPointerEnter={(event) => {
            if (event.pointerType !== 'touch') setHoveredGroup(groupId)
          }}
          onPointerLeave={() => setHoveredGroup(null)}
          onFocus={(event) => {
            if (event.currentTarget.matches(':focus-visible')) setFocusedGroup(groupId)
          }}
          onBlur={() => setFocusedGroup(null)}
          className={`${styles.marker} pointer-events-auto hover:z-20 focus-visible:z-20 ${selected ? 'z-10' : ''} ${commonStyles.focus}`}
          style={placement.style}
        />
      ))}
      {displayedPopover && (
        <CommentPopover
          key={displayedPopover.groupId}
          id={popoverId}
          issue={displayedPopover.issue}
          marker={displayedPopover.placement}
          viewport={size}
          open={popoverOpen}
          pinned={popoverOpen ? popoverPinned : (lastPopover?.pinned ?? false)}
          avatarUrl={avatarFor(displayedPopover.issue.ownerId)}
        />
      )}
    </div>
  )
}
