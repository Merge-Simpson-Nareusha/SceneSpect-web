import { useId, type ReactNode } from 'react'
import { commonStyles } from '../common/styles'

type CardOptions = {
  variant?: 'project'
  analysisStatus?: string
  analysisStatusLabel?: string
  children?: ReactNode
  className?: string
}

export type AIReviewCardProps = CardOptions &
  (
    | { status: 'unavailable'; description?: string }
    | {
        status?: 'ready'
        timecode?: string
        message: string
        onViewEvidence?: () => void
      }
  )

const analysisLabels = new Map([
  ['NOT_CONFIGURED', '분석 미설정'],
  ['QUEUED', '분석 대기'],
  ['RUNNING', '분석 중'],
  ['COMPLETED', '분석 완료'],
  ['FAILED', '분석 실패'],
])

function ReviewSparkle() {
  const gradientId = useId()

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[24px] shrink-0">
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2860F5" />
          <stop offset="100%" stopColor="#6BE7A0" />
        </linearGradient>
      </defs>
      <path
        d="M12 1c1.25 6.7 4.3 9.75 11 11-6.7 1.25-9.75 4.3-11 11C10.75 16.3 7.7 13.25 1 12c6.7-1.25 9.75-4.3 11-11Z"
        fill={`url(#${gradientId})`}
      />
    </svg>
  )
}

export default function AIReviewCard(props: AIReviewCardProps) {
  const { className = '', analysisStatus, analysisStatusLabel, children } = props
  const projectVariant = props.variant === 'project'
  const statusLabel =
    analysisStatusLabel ?? (analysisStatus ? analysisLabels.get(analysisStatus) : undefined)

  return (
    <article
      className={`${
        projectVariant
          ? 'flex w-[414px] max-w-full flex-col gap-4 rounded-[12px] border border-transparent p-4'
          : 'flex min-h-[121px] w-[414px] max-w-full flex-col justify-between gap-[11px] rounded-[10px] border border-[var(--theme-violet-border,#dccdfc)] bg-[var(--theme-violet-surface,#f5f1ff)] px-[16px] pt-[14px] pb-[13px]'
      } ${className}`}
      style={
        projectVariant
          ? {
              background:
                'linear-gradient(135deg, var(--theme-raised, #F4F8FF), var(--theme-surface, #FFFFFF)) padding-box, linear-gradient(135deg, #3296FF 0%, #69DCA4 100%) border-box',
            }
          : undefined
      }
    >
      {projectVariant ? (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <div className="flex min-w-0 items-center gap-2">
            <ReviewSparkle />
            <h3 className="text-[16px] font-semibold text-[var(--theme-text,#202b3e)]">
              AI 검토 의견
            </h3>
          </div>
          {statusLabel && (
            <span className="ml-auto shrink-0 text-[12px] text-[var(--theme-muted,#86909e)]">
              {statusLabel}
            </span>
          )}
        </div>
      ) : (
        <div className="ai-review-card__heading flex min-w-0 items-center gap-[9px] leading-[normal] text-[var(--theme-violet,#6945bf)]">
          <span className="ai-review-card__badge flex h-[24px] w-[52px] shrink-0 items-center justify-center rounded-[6px] bg-[#6945bf] text-[12px] font-semibold text-white">
            AI
          </span>
          <span className="ai-review-card__title truncate text-[15px] font-semibold">
            AI 검토 의견
          </span>
          {props.status !== 'unavailable' && props.timecode && (
            <span className="ai-review-card__timecode shrink-0 text-[12px] font-medium">
              {props.timecode}
            </span>
          )}
        </div>
      )}
      {props.status === 'unavailable' ? (
        props.description ? (
          <p role="status" className="text-[14px] text-[var(--theme-muted,#6b7280)]">
            {props.description}
          </p>
        ) : projectVariant ? (
          <div className="space-y-1">
            <p className="text-[14px] text-[var(--theme-muted,#6b7280)]">
              AI 검토 결과가 아직 연결되지 않았습니다.
            </p>
            <p className="text-[12px] text-[var(--theme-muted,#929aa8)]">
              분석 결과가 준비되면 이곳에 표시됩니다.
            </p>
          </div>
        ) : (
          <p className="text-[13px] text-[var(--theme-muted,#6b7280)]">
            AI 검토 결과가 아직 연결되지 않았습니다.
          </p>
        )
      ) : (
        <div className={projectVariant ? 'space-y-3' : 'contents'}>
          {projectVariant && props.timecode && (
            <span className="block text-[12px] font-medium text-[var(--theme-link,#2563eb)] tabular-nums">
              {props.timecode}
            </span>
          )}
          <p
            className={`ai-review-card__message font-medium text-[var(--theme-text,#16181d)] ${projectVariant ? 'text-[14px] break-words' : 'line-clamp-2 text-[13px]'}`}
          >
            {props.message}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-[8px]">
            <span className="ai-review-card__notice text-[11px] text-[var(--theme-muted,#6b7280)]">
              검토용 제안 · 심사 판정 아님
            </span>
            {props.onViewEvidence && (
              <button
                type="button"
                onClick={props.onViewEvidence}
                className={`shrink-0 cursor-pointer rounded-[4px] text-[12px] font-semibold hover:underline ${projectVariant ? 'text-[var(--theme-link,#2563eb)]' : 'text-[var(--theme-violet,#6945bf)]'} ${commonStyles.focus}`}
              >
                근거 보기 ›
              </button>
            )}
          </div>
        </div>
      )}
      {children}
    </article>
  )
}
