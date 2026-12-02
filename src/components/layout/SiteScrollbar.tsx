import { useLayoutEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { scrollSiteTo } from './siteScroll'
import './SiteScrollbar.css'

const clamp = (value: number, max: number) => Math.max(0, Math.min(max, value))

function getScrollMetrics(track: HTMLDivElement) {
  const root = document.scrollingElement ?? document.documentElement
  const scrollbar = track.getBoundingClientRect()
  const viewport = document.documentElement.clientHeight
  const documentHeight = root.scrollHeight
  const maxScroll = Math.max(0, documentHeight - viewport)
  const minimumThumb = parseFloat(getComputedStyle(track.children[0]).minHeight)
  const thumbSize = Math.min(scrollbar.height, Math.max(minimumThumb, scrollbar.height * viewport / documentHeight))
  const travel = scrollbar.height - thumbSize
  const scroll = clamp(root.scrollTop, maxScroll)
  const progress = maxScroll > 0 ? scroll / maxScroll : 0
  return { scrollbar, viewport, maxScroll, thumbSize, travel, scroll, progress }
}

export default function SiteScrollbar() {
  const trackRef = useRef<HTMLDivElement>(null)
  const dragOffset = useRef<number | null>(null)

  useLayoutEffect(() => {
    const track = trackRef.current
    if (!track) return

    const documentRoot = document.documentElement
    const page = document.getElementById('site-page-content')
    let frame = 0
    const update = () => {
      frame = 0
      const root = document.scrollingElement ?? documentRoot
      track.hidden = root.scrollHeight - documentRoot.clientHeight <= 1
      if (track.hidden) return

      const { thumbSize, travel, progress } = getScrollMetrics(track)
      track.style.setProperty('--scrollbar-thumb-size', `${thumbSize}px`)
      track.style.setProperty('--scrollbar-thumb-offset', `${travel * progress}px`)
      track.setAttribute('aria-valuenow', String(Math.round(progress * 100)))
    }
    const queueUpdate = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    documentRoot.setAttribute('data-site-scrollbar', '')
    const resize = new ResizeObserver(queueUpdate)
    resize.observe(document.body)
    if (page) resize.observe(page)
    window.addEventListener('scroll', queueUpdate, { passive: true })
    window.addEventListener('resize', queueUpdate)
    update()

    return () => {
      documentRoot.removeAttribute('data-site-scrollbar')
      resize.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', queueUpdate)
      window.removeEventListener('resize', queueUpdate)
    }
  }, [])

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !event.isPrimary) return

    const track = event.currentTarget
    const { scrollbar, thumbSize, travel, maxScroll, progress } = getScrollMetrics(track)
    if (!travel) return

    event.preventDefault()
    track.focus({ preventScroll: true })
    track.setPointerCapture(event.pointerId)
    const cursor = event.clientY - scrollbar.top
    const offset = cursor - progress * travel
    const onThumb = offset >= 0 && offset <= thumbSize
    dragOffset.current = onThumb ? offset : thumbSize / 2
    scrollSiteTo(clamp((cursor - dragOffset.current) / travel, 1) * maxScroll)
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const offset = dragOffset.current
    if (offset === null || !event.currentTarget.hasPointerCapture(event.pointerId)) return

    const { scrollbar, travel, maxScroll } = getScrollMetrics(event.currentTarget)
    if (travel > 0) scrollSiteTo(clamp((event.clientY - scrollbar.top - offset) / travel, 1) * maxScroll)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const { scroll, viewport, maxScroll } = getScrollMetrics(event.currentTarget)
    const key = event.key
    const pageStep = viewport * 0.9
    const positions: Record<string, number> = {
      ArrowUp: scroll - 48,
      ArrowDown: scroll + 48,
      PageUp: scroll - pageStep,
      PageDown: scroll + pageStep,
      Home: 0,
      End: maxScroll,
    }
    if (!Object.hasOwn(positions, key)) return

    event.preventDefault()
    scrollSiteTo(clamp(positions[key], maxScroll))
  }

  return (
    <div
      ref={trackRef}
      className="site-scrollbar"
      hidden
      role="scrollbar"
      aria-label="페이지 스크롤"
      aria-controls="site-page-content"
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onLostPointerCapture={() => {
        dragOffset.current = null
      }}
      onKeyDown={onKeyDown}
    >
      <span className="site-scrollbar__thumb" aria-hidden="true" />
    </div>
  )
}
