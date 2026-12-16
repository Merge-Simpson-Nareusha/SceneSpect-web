import { useId, useLayoutEffect, useRef, useState } from 'react'
import { commonStyles } from '../common/styles'
import type { TutorialStep } from './tutorialContext'

const edge = 12
const gap = 14
const padding = 5
const secondaryButton = `min-h-10 cursor-pointer rounded-lg px-2.5 text-sm font-semibold text-[var(--theme-muted,#526071)] hover:bg-[var(--theme-canvas,#f5f6f8)] ${commonStyles.focus}`

function findTarget(step: TutorialStep) {
  const visibleElement = (name: string) =>
    Array.from(document.querySelectorAll<HTMLElement>(`[data-tutorial="${name}"]`)).find(
      (element) => element.getClientRects().length > 0,
    )

  return visibleElement(step.target) ?? (step.fallbackTarget && visibleElement(step.fallbackTarget))
}

function positionGuide(target: DOMRect, card: DOMRect) {
  const width = document.documentElement.clientWidth
  const height = window.innerHeight
  const left = Math.max(0, target.left - padding)
  const top = Math.max(0, target.top - padding)
  const right = Math.min(width, target.right + padding)
  const bottom = Math.min(height, target.bottom + padding)
  if (right <= left || bottom <= top) return null

  const centeredLeft = (left + right - card.width) / 2
  const centeredTop = (top + bottom - card.height) / 2
  const clampLeft = (value: number) => Math.max(edge, Math.min(value, width - card.width - edge))
  const clampTop = (value: number) => Math.max(edge, Math.min(value, height - card.height - edge))
  const placements = [
    { fits: height - bottom >= card.height + gap + edge, left: centeredLeft, top: bottom + gap },
    { fits: top >= card.height + gap + edge, left: centeredLeft, top: top - gap - card.height },
    { fits: width - right >= card.width + gap + edge, left: right + gap, top: centeredTop },
    { fits: left >= card.width + gap + edge, left: left - gap - card.width, top: centeredTop },
  ]
  const panel = placements.find(({ fits }) => fits) ?? {
    left: centeredLeft,
    top: height - bottom >= top ? bottom + gap : top - gap - card.height,
  }

  return {
    spotlight: { left, top, width: right - left, height: bottom - top },
    panel: { left: clampLeft(panel.left), top: clampTop(panel.top) },
  }
}

export default function TutorialDialog({
  steps,
  stepIndex,
  onStepChange,
  onClose,
}: {
  steps: readonly TutorialStep[]
  stepIndex: number
  onStepChange: (index: number) => void
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const titleId = useId()
  const descriptionId = useId()
  const [layout, setLayout] = useState<ReturnType<typeof positionGuide>>(null)
  const step = steps[stepIndex]
  const isLastStep = stepIndex === steps.length - 1

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    dialog.showModal()
    return () => dialog.close()
  }, [])

  useLayoutEffect(() => {
    const card = cardRef.current
    if (!card) return

    titleRef.current?.focus({ preventScroll: true })
    let target: HTMLElement | null = null
    let frame = 0
    const measure = () => {
      const nextTarget = findTarget(step) || null
      if (nextTarget !== target) {
        if (target) resizeObserver.unobserve(target)
        target = nextTarget
        if (target) {
          resizeObserver.observe(target)
          const rect = target.getBoundingClientRect()
          if (rect.top < 92 || rect.bottom > window.innerHeight - edge) {
            target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
          }
        }
      }

      setLayout(
        target ? positionGuide(target.getBoundingClientRect(), card.getBoundingClientRect()) : null,
      )
    }
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    const resizeObserver = new ResizeObserver(schedule)
    resizeObserver.observe(card)
    const mutationObserver = new MutationObserver(schedule)
    const page = document.getElementById('site-page-content')
    if (page) mutationObserver.observe(page, { childList: true, subtree: true })
    window.addEventListener('resize', schedule)
    window.addEventListener('scroll', schedule, true)
    schedule()

    return () => {
      cancelAnimationFrame(frame)
      mutationObserver.disconnect()
      resizeObserver.disconnect()
      window.removeEventListener('resize', schedule)
      window.removeEventListener('scroll', schedule, true)
    }
  }, [step])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden overscroll-none bg-transparent p-0 backdrop:bg-transparent"
    >
      <div
        aria-hidden="true"
        className={
          layout
            ? 'pointer-events-none absolute rounded-xl shadow-[0_0_0_150vmax_rgb(8_13_27/0.72)] ring-2 ring-[#83aaff]'
            : 'pointer-events-none absolute inset-0 bg-[#080d1b]/72'
        }
        style={layout?.spotlight}
      />
      <div
        ref={cardRef}
        style={layout?.panel}
        className={`absolute max-h-[calc(100%-24px)] w-[min(22rem,calc(100%-24px))] space-y-3 overflow-y-auto rounded-2xl border border-[var(--theme-border,#dce4f0)] bg-[var(--theme-surface,#fff)] p-4 text-[var(--theme-text,#171a21)] shadow-xl sm:p-5 ${layout ? '' : 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2'}`}
      >
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-[var(--theme-link,#2864e9)]">
            {stepIndex + 1} / {steps.length} 단계
          </p>
          <button
            type="button"
            aria-label="튜토리얼 닫기"
            onClick={onClose}
            className={`${secondaryButton} -m-2 w-10`}
          >
            <span className="text-2xl leading-none">×</span>
          </button>
        </div>
        <div className="space-y-1">
          <h2 ref={titleRef} id={titleId} tabIndex={-1} className="text-lg font-bold outline-none">
            {step.title}
          </h2>
          <p id={descriptionId} className="text-sm leading-6 text-[var(--theme-muted,#526071)]">
            {step.description}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-1">
          <button type="button" onClick={onClose} className={secondaryButton}>
            건너뛰기
          </button>
          <div className="flex gap-1">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={() => onStepChange(stepIndex - 1)}
                className={secondaryButton}
              >
                이전
              </button>
            )}
            <button
              type="button"
              onClick={isLastStep ? onClose : () => onStepChange(stepIndex + 1)}
              className={`min-h-10 min-w-16 cursor-pointer rounded-lg bg-[#2854c5] px-3 text-sm font-semibold text-white hover:bg-[#2248ad] ${commonStyles.focus}`}
            >
              {isLastStep ? '완료' : '다음'}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  )
}
