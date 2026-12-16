import { useId, useState, type ReactNode } from 'react'
import { commonStyles } from '../common/styles'
import PositionIcon from './PositionIcon'
import ReviewActions from './ReviewActions'
import ReviewAvatar from './ReviewAvatar'

type IssueRowProps = {
  timecode: string
  title: string
  description?: string
  author: string
  avatarUrl?: string
  commentCount: number
  hasPosition?: boolean
  selected: boolean
  editor?: ReactNode
  thread: ReactNode
  onSelect: () => void
  onEdit?: () => void
  onDelete?: () => void
  actionsDisabled: boolean
}

export default function IssueRow({
  timecode,
  title,
  description,
  author,
  avatarUrl,
  commentCount,
  hasPosition,
  selected,
  editor,
  thread,
  onSelect,
  onEdit,
  onDelete,
  actionsDisabled,
}: IssueRowProps) {
  const threadId = useId()
  const [threadState, setThreadState] = useState<'unopened' | 'open' | 'closed'>('unopened')
  const expanded = threadState === 'open'
  const toggleThread = () => setThreadState((state) => (state === 'open' ? 'closed' : 'open'))
  const showActions = !editor && onEdit && onDelete

  const content = (
    <>
      <span className="col-start-1 row-start-1 flex items-center gap-1 self-start text-[15px] leading-6 font-semibold text-[var(--theme-link,#2563eb)]">
        {timecode}
        {hasPosition && (
          <span role="img" aria-label="좌표 코멘트" title="좌표 코멘트">
            <PositionIcon className="size-3.5" />
          </span>
        )}
      </span>
      {editor ? (
        <div className="col-start-2 row-start-1 min-w-0 self-start">{editor}</div>
      ) : (
        <span className={`col-start-2 row-start-1 min-w-0 self-start ${showActions ? 'pr-8' : ''}`}>
          <span
            className="line-clamp-2 text-[16px] leading-6 font-semibold break-words text-[var(--theme-text,#16181d)]"
            title={title}
          >
            {title}
          </span>
          {description && (
            <span className="mt-1 line-clamp-2 text-[13px] break-words text-[var(--theme-muted,#6b7280)]">
              {description}
            </span>
          )}
        </span>
      )}
      <span className="col-span-2 row-start-2 flex min-w-0 items-center gap-2 self-end pr-[76px] text-[13px] text-[var(--theme-muted,#5f6368)]">
        <ReviewAvatar src={avatarUrl} size="issue" />
        <span className="truncate">{author}</span>
      </span>
    </>
  )

  const layout =
    'grid min-h-[79px] w-full grid-cols-[auto_minmax(0,1fr)] grid-rows-[1fr_auto] gap-x-2 gap-y-2 rounded-[10px] px-3 pt-2.5 text-left'

  return (
    <div
      className={`rounded-[10px] border bg-[var(--theme-surface,#fff)] pb-2.5 ${selected ? 'border-[var(--theme-focus,#2563eb)] ring-1 ring-[var(--theme-focus,#2563eb)]/15' : 'border-[var(--theme-border,#e3e6eb)] hover:border-[var(--theme-selected-border,#b9c9e7)]'}`}
    >
      <div className="relative">
        {editor ? (
          <div className={layout}>{content}</div>
        ) : (
          <button
            type="button"
            onClick={() => {
              onSelect()
              toggleThread()
            }}
            aria-pressed={selected}
            aria-expanded={expanded}
            aria-controls={threadId}
            className={`${layout} ${commonStyles.focus}`}
          >
            {content}
          </button>
        )}
        {showActions && (
          <ReviewActions
            label={`${title} 더보기`}
            className="absolute top-2 right-2.5"
            disabled={actionsDisabled}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        )}
        <button
          type="button"
          data-tutorial="review-comments"
          aria-expanded={expanded}
          aria-controls={threadId}
          aria-label={`${title} 댓글 ${commentCount}개`}
          onClick={toggleThread}
          className={`absolute right-3 bottom-0 flex h-7 items-center gap-1.5 rounded-[6px] px-1.5 text-[12px] hover:bg-[var(--theme-selected,#eff5ff)] hover:text-[var(--theme-link,#2563eb)] ${expanded ? 'text-[var(--theme-link,#2563eb)]' : 'text-[var(--theme-muted,#5f6368)]'} ${commonStyles.focus}`}
        >
          <span
            aria-hidden="true"
            className="relative block size-[12px] rounded-full border border-current after:absolute after:bottom-[-1px] after:left-0 after:size-[3px] after:rotate-[-12deg] after:border-b after:border-l after:border-current after:bg-[var(--theme-surface,#fff)] after:content-['']"
          />
          {commentCount}
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            className={`size-[14px] shrink-0 transition-transform duration-200 motion-reduce:transition-none ${expanded ? 'rotate-180' : ''}`}
          >
            <path
              d="m4 6 4 4 4-4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
      <div
        id={threadId}
        inert={!expanded}
        className={`grid min-w-0 grid-cols-[minmax(0,1fr)] transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
      >
        <div className="min-h-0 min-w-0 overflow-hidden">
          {threadState !== 'unopened' && (
            <div className="mr-3 ml-[26px] border-l border-[var(--theme-border,#e3e6eb)] pt-3 pl-3 sm:pl-4">
              {thread}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
