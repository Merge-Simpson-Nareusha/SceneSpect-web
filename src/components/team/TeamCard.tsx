import { useState } from 'react'
import { commonStyles } from '../common/styles'
import { Skeleton } from '../feedback'
import type { TeamMember } from './types'
import TeamAvatar from './TeamAvatar'
import more from '../../assets/icons/team/card-more.svg'
import arrow from '../../assets/icons/team/card-arrow.svg'

type CardMember = Pick<TeamMember, 'id' | 'name' | 'avatarSrc'>

const cardLayout =
  'flex h-[244px] w-[400px] max-w-full flex-col gap-[12px] rounded-[12px] border border-[var(--theme-border,#e5e7eb)] bg-[var(--theme-surface,#fff)] p-[4px]'
const cardHeader = 'flex h-[64px] shrink-0 items-center justify-between px-[18px] py-[9px]'
const cardBody = 'flex min-h-0 flex-1 flex-col justify-between px-[18px] pb-[18px]'

export function TeamCardSkeleton() {
  return (
    <div aria-hidden="true" className={cardLayout}>
      <div className={cardHeader}>
        <Skeleton circle className="size-[46px]" />
        <Skeleton className="h-2 w-5" />
      </div>
      <div className={cardBody}>
        <div className="space-y-2">
          <Skeleton className="h-8 w-3/5 max-sm:h-[26px]" />
          <Skeleton className="h-4 w-4/5" />
        </div>
        <div className="flex gap-1">
          {[1, 2, 3].map((member) => (
            <Skeleton key={member} circle className="size-[30px]" />
          ))}
        </div>
        <Skeleton className="h-4 w-12" />
      </div>
    </div>
  )
}

export type TeamCardProps = {
  name: string
  description: string
  memberCount: number
  role: string
  avatarSrc?: string
  members?: CardMember[]
  onOpen: () => void
  onSettings: () => void
  className?: string
}

function MemberAvatar({ name, avatarSrc }: CardMember) {
  const [imageFailed, setImageFailed] = useState(false)
  return (
    <span
      role="img"
      aria-label={name}
      className="flex size-[30px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--theme-control-border,#fff)] bg-[#1142b0] text-[13px] font-medium text-white"
    >
      {avatarSrc && !imageFailed ? (
        <img
          src={avatarSrc}
          alt=""
          loading="lazy"
          onError={() => setImageFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        (Array.from(name.trim())[0] ?? '?')
      )}
    </span>
  )
}

export default function TeamCard({
  name,
  description,
  memberCount,
  role,
  avatarSrc,
  members,
  onOpen,
  onSettings,
  className = '',
}: TeamCardProps) {
  const visibleMembers = members?.slice(0, 5)
  const extraMembers = Math.max(0, memberCount - (visibleMembers?.length ?? 0))
  return (
    <article
      data-tutorial="team-card"
      className={`${cardLayout} group relative text-[var(--theme-text,#16181d)] transition-colors focus-within:border-[var(--theme-selected-border,#b7cbff)] focus-within:bg-[var(--theme-hover,#f8faff)] hover:border-[var(--theme-selected-border,#b7cbff)] hover:bg-[var(--theme-hover,#f8faff)] motion-reduce:transition-none ${className}`}
    >
      <button
        type="button"
        aria-label={`${name} 팀 열기`}
        onClick={onOpen}
        className={`absolute inset-0 cursor-pointer rounded-[12px] ${commonStyles.focus}`}
      />
      <div className={`${cardHeader} pointer-events-none`}>
        <TeamAvatar src={avatarSrc} className="size-[46px] shrink-0 rounded-full object-cover" />
        <button
          type="button"
          data-tutorial="team-settings"
          aria-label={`${name} 팀 설정`}
          onClick={onSettings}
          className={`pointer-events-auto relative z-10 flex size-[32px] translate-x-[5px] cursor-pointer items-center justify-center rounded-[8px] ${commonStyles.focus}`}
        >
          <img src={more} alt="" className="theme-icon h-auto w-[22px] max-w-none shrink-0" />
        </button>
      </div>
      <div className={`${cardBody} pointer-events-none`}>
        <div className="flex min-w-0 flex-col gap-[2px] leading-[normal] tracking-[-0.04em]">
          <h3 className="truncate text-[32px] font-medium max-sm:text-[26px]" title={name}>
            {name}
          </h3>
          <p className="line-clamp-2 text-[16px]" title={description}>
            {description}
          </p>
        </div>
        <div
          role="group"
          className="flex min-h-[30px] items-center gap-[6px]"
          aria-label={`팀 멤버 ${memberCount}명`}
        >
          {visibleMembers?.length ? (
            <>
              <div className="flex -space-x-[8px]">
                {visibleMembers.map((member) => (
                  <MemberAvatar key={`${member.id}:${member.avatarSrc ?? ''}`} {...member} />
                ))}
              </div>
              {extraMembers > 0 && (
                <span className="text-[14px] leading-[normal] tracking-[-0.04em]">
                  +{extraMembers}
                </span>
              )}
            </>
          ) : (
            <span className="text-sm text-[var(--theme-muted,#646e7c)]">팀원 {memberCount}명</span>
          )}
        </div>
        <div className="flex items-center justify-between text-[16px] leading-[normal] tracking-[-0.04em]">
          <p>{role}</p>
          <span
            className="flex items-center gap-[2px] opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
            aria-hidden="true"
          >
            팀 열기
            <img
              src={arrow}
              alt=""
              className="theme-icon w-[14px] max-w-none shrink-0 -scale-y-100 rotate-180"
            />
          </span>
        </div>
      </div>
    </article>
  )
}
