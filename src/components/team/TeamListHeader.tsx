import type { TeamSort } from './types'
import TeamSortButton from './TeamSortButton'
import TeamCreateButton from './TeamCreateButton'

export type TeamListHeaderProps = {
  title?: string
  sort: TeamSort
  onSortChange: (value: TeamSort) => void
  onCreate: () => void
  className?: string
}

export default function TeamListHeader({
  title = '내 팀',
  sort,
  onSortChange,
  onCreate,
  className = '',
}: TeamListHeaderProps) {
  return (
    <header
      className={`flex w-full items-start justify-between gap-[24px] px-[70px] py-[16px] text-[var(--theme-text,#16181d)] ${className}`}
    >
      <h2 data-tutorial="teams-heading" className="text-[32px] leading-[normal] font-semibold tracking-[-0.04em] max-md:text-[28px] max-sm:text-[24px]">
        {title}
      </h2>
      <div className="flex shrink-0 items-center gap-[16px] max-md:gap-3">
        <TeamSortButton value={sort} onChange={onSortChange} />
        <TeamCreateButton data-tutorial="create-team" onClick={onCreate} />
      </div>
    </header>
  )
}
