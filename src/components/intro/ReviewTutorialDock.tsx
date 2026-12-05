// Dock magnification adapted from ThanasOS, src/components/macos/Dock.tsx.
// MIT © 2026 Thanas R. See public/licenses/thanas-os.txt.

import { Fragment, useEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import ReviewTutorialAppIcon from './ReviewTutorialAppIcon'
import './ReviewTutorialDock.css'

type DockItem = {
  id: string
  label: string
  icon: ReactNode
  active?: boolean
  onActivate: () => void
}

type ReviewTutorialDockProps = {
  visible: boolean
  apps: DockItem[]
  playback: DockItem
  videoId: string
  error: string
}

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function clearMagnification(dock: HTMLDivElement) {
  dock.querySelectorAll<HTMLButtonElement>('[data-tutorial-app]').forEach((button) => {
    button.style.removeProperty('--intro-review-dock-scale')
  })
}

function magnifyApps({ currentTarget: dock, clientX, pointerType }: PointerEvent<HTMLDivElement>) {
  if (pointerType !== 'mouse' || window.matchMedia(REDUCED_MOTION).matches) return

  const apps = dock.querySelectorAll<HTMLButtonElement>('[data-tutorial-app]')
  const icon = apps[0]?.querySelector<HTMLElement>('.intro-review__tutorial-icon')
  const playback = dock.querySelector<HTMLButtonElement>('.intro-review__tutorial-app--playback')
  const pricing = dock.querySelector<HTMLElement>('[data-tutorial-pricing]')
  if (!icon || !playback || !pricing) return

  const iconSize = icon.offsetWidth
  const gap = parseFloat(getComputedStyle(dock).columnGap)
  const iconStep = iconSize + gap
  const playbackGap = parseFloat(getComputedStyle(playback).marginInlineStart)
  const pricingReveal = Number(getComputedStyle(pricing).getPropertyValue('--intro-review-pricing-reveal'))
  const baseWidth = (apps.length + pricingReveal) * iconStep + iconSize + playbackGap
  const bounds = dock.getBoundingClientRect()
  const localX = (clientX - bounds.left) * dock.offsetWidth / bounds.width
  // Use the unmagnified centers so the target stays stable as the tray grows.
  const start = (dock.offsetWidth - baseWidth) / 2
  const radius = iconStep * 2

  apps.forEach((button, index) => {
    const center = start + index * iconStep + iconSize / 2
    const distance = Math.min(Math.abs(localX - center) / radius, 1)
    const magnification = (1 + Math.cos(Math.PI * distance)) / 2
    button.style.setProperty('--intro-review-dock-scale', String(1 + 0.55 * magnification))
  })
}

function activateItem(item: DockItem, button: HTMLButtonElement) {
  item.onActivate()
  if (window.matchMedia(REDUCED_MOTION).matches) return

  button.animate(
    [
      { transform: 'translateY(0)' },
      { transform: 'translateY(-7px)', offset: 0.42 },
      { transform: 'translateY(0)' },
    ],
    { duration: 280, easing: 'ease-out' },
  )
}

export default function ReviewTutorialDock({
  visible,
  apps,
  playback,
  videoId,
  error,
}: ReviewTutorialDockProps) {
  const dockRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!visible && dockRef.current) clearMagnification(dockRef.current)
  }, [visible])

  return (
    <div
      ref={dockRef}
      className="intro-review__tutorial-dock"
      data-visible={visible || undefined}
      inert={!visible}
      role="group"
      aria-label="튜토리얼 영상"
      onPointerMove={magnifyApps}
      onPointerLeave={({ currentTarget }) => clearMagnification(currentTarget)}
    >
      {[...apps, playback].map((item) => {
        const isPlayback = item === playback
        return (
          <Fragment key={item.id}>
            {isPlayback && (
              <span className="intro-review__tutorial-pricing" data-tutorial-pricing aria-hidden="true">
                <span className="intro-review__tutorial-icon"><ReviewTutorialAppIcon kind="pricing" /></span>
              </span>
            )}
            <button
              type="button"
              className={`intro-review__tutorial-app${isPlayback ? ' intro-review__tutorial-app--playback' : ''}`}
              data-tutorial-app={!isPlayback || undefined}
              aria-label={item.label}
              aria-controls={videoId}
              aria-pressed={item.active}
              onClick={({ currentTarget }) => activateItem(item, currentTarget)}
            >
              <span className="intro-review__tutorial-icon" aria-hidden="true">{item.icon}</span>
              <span className="intro-review__tutorial-tooltip" aria-hidden="true">{item.label}</span>
            </button>
          </Fragment>
        )
      })}
      {error && <p className="intro-review__tutorial-error" role="status">{error}</p>}
    </div>
  )
}
