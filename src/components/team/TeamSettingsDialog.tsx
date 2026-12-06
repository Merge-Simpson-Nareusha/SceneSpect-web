import { useEffect, useId, useRef, useState } from 'react'
import { commonStyles } from '../common/styles'
import InlineFeedback from '../feedback/InlineFeedback'
import TeamAvatar from './TeamAvatar'
import TeamCreateButton from './TeamCreateButton'
import TeamMemberRow from './TeamMemberRow'
import type { TeamDetails, TeamJoinRequest, TeamMember } from './types'
import close from '../../assets/icons/team/close.svg'
import edit from '../../assets/icons/team/avatar-edit.svg'
import separator from '../../assets/icons/team/separator.svg'

export type TeamSettingsDialogProps = {
  open: boolean
  onClose: () => void
  value: TeamDetails
  onChange: (value: TeamDetails) => void
  onSave: (value: TeamDetails) => void | Promise<void>
  members: TeamMember[]
  joinRequests?: TeamJoinRequest[]
  onAvatarChange: (file: File) => void | Promise<void>
  onInvite: () => void
  onMemberMenu: (member: TeamMember) => void
  onMemberRoleChange?: (member: TeamMember, role: string) => void | Promise<void>
  onMemberWarning?: (member: TeamMember) => void | Promise<void>
  onMemberRemove?: (member: TeamMember) => void | Promise<void>
  onReviewJoinRequest?: (requestId: string, accept: boolean) => void | Promise<void>
  onTransferRequest: (userId: string) => void | Promise<void>
  onLeaveRequest?: () => void | Promise<void>
  onDeleteRequest: () => void
  canEditDetails?: boolean
  canManageMembers?: boolean
  canTransferLeadership?: boolean
  canDeleteTeam?: boolean
  canLeaveTeam?: boolean
  initialView?: 'info' | 'members'
  saving?: boolean
  saveError?: string
  statusMessage?: string
}

function Divider() {
  return (
    <div className="h-[2px] w-full overflow-hidden" aria-hidden="true">
      <img src={separator} alt="" className="theme-divider max-w-none -translate-y-[1px]" />
    </div>
  )
}

const fields = [
  { key: 'name', label: '팀 이름', placeholder: '팀 이름', required: true },
  { key: 'description', label: '팀 설명', placeholder: '팀 설명을 입력해 주세요', required: false },
  {
    key: 'youtubeUrl',
    label: '팀 유튜브 링크',
    placeholder: '유튜브 채널 링크를 입력해 주세요',
    required: false,
  },
  {
    key: 'guidelines',
    label: '팀 가이드라인',
    placeholder: '팀의 프로젝트에서 AI의 판단기준을 입력하세요',
    required: false,
  },
] as const

type FieldError = { field: (typeof fields)[number]['key']; message: string }

function validateDetails(value: TeamDetails): FieldError | null {
  for (const field of fields) {
    if (field.required && !value[field.key].trim()) {
      return { field: field.key, message: `${field.label}을 입력해 주세요.` }
    }
    if (field.key === 'youtubeUrl' && value.youtubeUrl.trim()) {
      try {
        new URL(value.youtubeUrl)
      } catch {
        return { field: 'youtubeUrl', message: '유효한 팀 유튜브 링크를 입력해 주세요.' }
      }
    }
  }
  return null
}

function SettingsContent({
  onClose,
  value,
  onChange,
  onSave,
  members,
  joinRequests = [],
  onAvatarChange,
  onInvite,
  onMemberMenu,
  onMemberRoleChange,
  onMemberWarning,
  onMemberRemove,
  onReviewJoinRequest,
  onTransferRequest,
  onLeaveRequest,
  onDeleteRequest,
  canEditDetails = true,
  canManageMembers = true,
  canTransferLeadership = true,
  canDeleteTeam = true,
  canLeaveTeam = false,
  initialView = 'info',
  saving = false,
  saveError,
  statusMessage,
}: Omit<TeamSettingsDialogProps, 'open'>) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const saveErrorRef = useRef<HTMLDivElement>(null)
  const footerRef = useRef<HTMLElement>(null)
  const [initialValue] = useState(value)
  const [view, setView] = useState(initialView)
  const [validationError, setValidationError] = useState<FieldError | null>(null)
  const [closeNotice, setCloseNotice] = useState('')
  const [selectedTransferTargetId, setSelectedTransferTargetId] = useState('')
  const transferTargetId = members.some(
    (member) =>
      member.id === selectedTransferTargetId &&
      member.apiRole !== 'LEADER' &&
      member.role !== '팀장',
  )
    ? selectedTransferTargetId
    : ''
  const transferCandidates = members.filter(
    (member) => member.apiRole !== 'LEADER' && member.role !== '팀장',
  )
  const id = useId()
  const hasUnsavedChanges =
    value.name !== initialValue.name ||
    value.description !== initialValue.description ||
    value.youtubeUrl !== initialValue.youtubeUrl ||
    value.guidelines !== initialValue.guidelines ||
    value.avatarSrc !== initialValue.avatarSrc

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      dialog.close()
      document.body.style.overflow = previousOverflow
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [])

  useEffect(() => {
    if (validationError && view === 'info') {
      document.getElementById(`${id}-${validationError.field}`)?.focus()
    }
  }, [id, validationError, view])

  useEffect(() => {
    if (saveError) saveErrorRef.current?.focus()
  }, [saveError])

  const saveChanges = () => {
    if (saving) return
    setCloseNotice('')
    const error = validateDetails(value)
    setValidationError(error)
    if (error) {
      setView('info')
      return
    }
    if (canEditDetails) onSave(value)
  }

  const requestClose = () => {
    if (saving) return
    if (hasUnsavedChanges) {
      setCloseNotice(
        '저장되지 않은 변경사항이 있습니다. 변경사항 저장을 눌러 저장한 뒤 닫아 주세요.',
      )
      window.requestAnimationFrame(() => {
        footerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
      })
      return
    }
    onClose()
  }

  const cancelChanges = () => {
    if (saving) return
    onChange(initialValue)
    setCloseNotice('')
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-help`}
      onKeyDown={(event) => {
        if (event.key !== 'Tab') return
        const dialog = event.currentTarget
        const controls = [
          ...dialog.querySelectorAll<HTMLElement>(
            'button:not(:disabled):not([tabindex="-1"]), input:not(:disabled):not([tabindex="-1"]), textarea:not(:disabled):not([tabindex="-1"]), a[href], [tabindex="0"]',
          ),
        ].filter((element) => element.getClientRects().length > 0)
        const first = controls[0]
        const last = controls.at(-1)
        if (!first || !last) {
          event.preventDefault()
          return
        }
        if (
          event.shiftKey &&
          (document.activeElement === first || document.activeElement === dialog)
        ) {
          event.preventDefault()
          last.focus()
        } else if (
          !event.shiftKey &&
          (document.activeElement === last || document.activeElement === dialog)
        ) {
          event.preventDefault()
          first.focus()
        }
      }}
      onCancel={(event) => {
        event.preventDefault()
        requestClose()
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget || saving) return
        const bounds = event.currentTarget.getBoundingClientRect()
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          requestClose()
      }}
      className="m-auto h-[calc(100svh-48px)] max-h-[calc(100svh-48px)] w-[1000px] max-w-[calc(100vw-48px)] overflow-y-auto rounded-[12px] border-2 border-[var(--theme-border,#e5e7eb)] bg-[var(--theme-surface,#fff)] p-0 text-[var(--theme-text,#16181d)] backdrop:bg-black/40"
    >
      <form
        noValidate
        className="flex flex-col gap-[20px] px-[20px] pt-[24px] pb-[32px] max-sm:px-4 max-sm:pt-4 max-sm:pb-6"
        aria-busy={saving}
        onSubmit={(event) => {
          event.preventDefault()
        }}
      >
        <header className="flex items-center justify-between gap-[20px] pr-[20px] pl-[10px] max-sm:gap-2 max-sm:pr-0 max-sm:pl-0">
          <div className="flex min-w-0 flex-col gap-[6px] leading-[normal] font-medium tracking-[-0.04em]">
            <h2 id={`${id}-title`} className="text-[32px] max-sm:text-[26px]">
              팀 설정
            </h2>
            <p id={`${id}-help`} className="text-[16px] text-[var(--theme-muted,#6b7280)] max-sm:text-[14px]">
              팀 정보와 멤버를 관리할 수 있습니다.
            </p>
          </div>
          <button
            type="button"
            aria-label="팀 설정 닫기"
            disabled={saving}
            onClick={requestClose}
            className={`flex size-[36px] shrink-0 cursor-pointer items-center justify-end rounded-[8px] disabled:cursor-wait max-sm:size-8 ${commonStyles.focus}`}
          >
            <img src={close} alt="" className="theme-icon w-[36.7696px] max-w-none shrink-0" />
          </button>
        </header>
        <div className="flex flex-col gap-[28px] max-sm:gap-5">
          <div
            role="tablist"
            aria-label="팀 설정 항목"
            className="flex gap-[28px] border-b-2 border-[var(--theme-border,#e5e7eb)] px-[10px] max-sm:gap-4 max-sm:px-0"
            onKeyDown={(event) => {
              const tabs = [
                ...event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
              ]
              const index = tabs.indexOf(document.activeElement as HTMLButtonElement)
              let next: number
              if (event.key === 'ArrowRight' || event.key === 'ArrowLeft')
                next = 1 - Math.max(0, index)
              else if (event.key === 'Home') next = 0
              else if (event.key === 'End') next = 1
              else return
              event.preventDefault()
              setView(next === 0 ? 'info' : 'members')
              tabs[next]?.focus()
            }}
          >
            {(['info', 'members'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                id={`${id}-${tab}-tab`}
                aria-selected={view === tab}
                aria-controls={view === tab ? `${id}-${tab}-panel` : undefined}
                tabIndex={view === tab ? 0 : -1}
                onClick={() => setView(tab)}
                className={`cursor-pointer border-b-2 px-[2px] py-[12px] text-[18px] leading-[normal] font-medium tracking-[-0.04em] max-sm:py-2 max-sm:text-[16px] ${view === tab ? 'border-[var(--theme-focus,#2563eb)] text-[var(--theme-link,#2563eb)]' : 'border-transparent'} ${commonStyles.focus}`}
              >
                {tab === 'info' ? '기본 정보' : '멤버관리'}
              </button>
            ))}
          </div>
          {view === 'info' ? (
            <div
              role="tabpanel"
              id={`${id}-info-panel`}
              aria-labelledby={`${id}-info-tab`}
              className="flex flex-col gap-[28px] max-sm:gap-5"
            >
              <div className="flex items-center gap-[10px] pr-[20px] pl-[10px]">
                <input
                  ref={avatarInputRef}
                  type="file"
                  disabled={saving}
                  accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                  aria-label="팀 프로필 이미지 선택"
                  className="sr-only"
                  tabIndex={-1}
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0]
                    if (file) onAvatarChange(file)
                    event.currentTarget.value = ''
                  }}
                />
                {canEditDetails ? (
                  <button
                    type="button"
                    aria-label="팀 프로필 변경"
                    disabled={saving}
                    onClick={() => avatarInputRef.current?.click()}
                    className={`group/avatar relative flex size-[64px] shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-[12px] bg-[#2563eb] text-[32px] leading-[normal] font-medium text-white enabled:hover:bg-[var(--theme-primary-hover,#6b98f0)] enabled:focus-visible:bg-[var(--theme-primary-hover,#6b98f0)] ${commonStyles.focus}`}
                  >
                    <TeamAvatar
                      src={value.avatarSrc}
                      initial={Array.from(value.name.trim())[0] || 'S'}
                      className="size-[64px] object-cover group-enabled/avatar:group-hover/avatar:opacity-10 group-enabled/avatar:group-focus-visible/avatar:opacity-10"
                    />
                    <img
                      src={edit}
                      alt=""
                      className="absolute hidden size-[30px] max-w-none group-enabled/avatar:group-hover/avatar:block group-enabled/avatar:group-focus-visible/avatar:block"
                    />
                  </button>
                ) : (
                  <TeamAvatar
                    src={value.avatarSrc}
                    initial={Array.from(value.name.trim())[0] || 'S'}
                    className="size-[64px] shrink-0 rounded-[12px] bg-[#2563eb] object-cover text-[32px] font-medium text-white"
                  />
                )}
                <div className="leading-[normal] font-medium tracking-[-0.02em]">
                  <p className="text-[20px]">팀 프로필</p>
                  <p className="text-[14px] text-[var(--theme-muted,#6b7280)]">목록에 표시되는 팀 아이콘</p>
                </div>
              </div>
              {fields.map((field) => (
                <div
                  key={field.key}
                  className={`flex flex-col gap-[4px] px-[10px] max-sm:px-0 ${field.key === 'guidelines' ? 'min-h-[140px]' : 'min-h-[80px]'}`}
                >
                  <div className="flex items-center justify-between gap-[16px] leading-[normal] font-medium">
                    <label
                      htmlFor={`${id}-${field.key}`}
                      className="text-[16px] tracking-[-0.04em]"
                    >
                      {field.label}
                    </label>
                    <span className="text-[14px] tracking-[-0.02em] text-[var(--theme-muted,#b0b0b0)]">
                      {field.required ? '필수' : '선택'}
                    </span>
                  </div>
                  {field.key === 'guidelines' ? (
                    <textarea
                      id={`${id}-${field.key}`}
                      required
                      aria-invalid={validationError?.field === field.key || undefined}
                      aria-describedby={
                        validationError?.field === field.key
                          ? `${id}-${field.key}-error`
                          : undefined
                      }
                      disabled={saving || !canEditDetails}
                      placeholder={field.placeholder}
                      value={value[field.key]}
                      onChange={(event) => {
                        onChange({ ...value, [field.key]: event.currentTarget.value })
                        setValidationError(null)
                      }}
                      className={`min-h-[120px] w-full shrink-0 resize-y rounded-[4px] border border-[var(--theme-control-border,#ececec)] p-[16px] text-[16px] leading-[normal] tracking-[-0.04em] placeholder:text-[var(--theme-muted,#b0b0b0)] aria-invalid:border-[var(--theme-danger-border,#ef4444)] ${commonStyles.focus}`}
                    />
                  ) : (
                    <input
                      id={`${id}-${field.key}`}
                      type={field.key === 'youtubeUrl' ? 'url' : 'text'}
                      required={field.required}
                      aria-invalid={validationError?.field === field.key || undefined}
                      aria-describedby={
                        validationError?.field === field.key
                          ? `${id}-${field.key}-error`
                          : undefined
                      }
                      disabled={saving || !canEditDetails}
                      placeholder={field.placeholder}
                      value={value[field.key]}
                      onChange={(event) => {
                        onChange({ ...value, [field.key]: event.currentTarget.value })
                        setValidationError(null)
                      }}
                      className={`h-[48px] w-full shrink-0 rounded-[4px] border border-[var(--theme-control-border,#ececec)] px-[16px] text-[16px] leading-[normal] tracking-[-0.04em] placeholder:text-[var(--theme-muted,#b0b0b0)] aria-invalid:border-[var(--theme-danger-border,#ef4444)] ${commonStyles.focus}`}
                    />
                  )}
                  {validationError?.field === field.key && (
                    <InlineFeedback
                      id={`${id}-${field.key}-error`}
                      message={validationError.message}
                      variant="inline"
                      className="text-[14px] leading-[normal] text-[var(--theme-danger,#ef4444)]"
                    />
                  )}
                </div>
              ))}
              <Divider />
              {canDeleteTeam && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={onDeleteRequest}
                  className={`w-max cursor-pointer px-[16px] text-[16px] leading-[normal] font-medium tracking-[-0.02em] text-[var(--theme-danger,#ef4444)] disabled:cursor-wait ${commonStyles.focus}`}
                >
                  팀 삭제
                </button>
              )}
              {canLeaveTeam && onLeaveRequest && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    if (window.confirm('정말 이 팀에서 나가시겠어요?')) void onLeaveRequest()
                  }}
                  className={`w-max cursor-pointer px-[16px] text-[16px] leading-[normal] font-medium tracking-[-0.02em] text-[var(--theme-danger,#ef4444)] disabled:cursor-wait ${commonStyles.focus}`}
                >
                  팀 나가기
                </button>
              )}
              <Divider />
            </div>
          ) : (
            <div
              role="tabpanel"
              id={`${id}-members-panel`}
              aria-labelledby={`${id}-members-tab`}
              className="flex flex-col gap-[28px] max-sm:gap-5"
            >
              <div className="flex items-center justify-between gap-[20px] px-[10px] max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:px-0">
                <h3 className="flex gap-[8px] text-[20px] leading-[normal] font-semibold tracking-[-0.04em] text-[var(--theme-text,#000)]">
                  팀 멤버<span className="text-[16px] text-[var(--theme-muted,#6b7280)]">{members.length}명</span>
                  {joinRequests.length > 0 && (
                    <span className="rounded-full bg-[var(--theme-selected,#eaf1ff)] px-2 py-0.5 text-[12px] font-medium text-[var(--theme-link,#2563eb)]">
                      새로운 팀원 {joinRequests.length}
                    </span>
                  )}
                </h3>
                {canManageMembers && (
                  <TeamCreateButton
                    icon="invite"
                    onClick={onInvite}
                    disabled={saving}
                    className="max-sm:w-full"
                  >
                    팀원 초대
                  </TeamCreateButton>
                )}
              </div>
              <ul className="flex flex-col gap-[20px] rounded-[12px] border-2 border-[var(--theme-border,#e5e7eb)] p-[24px] max-sm:gap-3 max-sm:p-3">
                {members.map((member) => (
                  <li key={member.id}>
                    <TeamMemberRow
                      member={member}
                      disabled={saving}
                      onMenuClick={canManageMembers ? onMemberMenu : undefined}
                      onRoleChange={canManageMembers ? onMemberRoleChange : undefined}
                      onWarning={canManageMembers ? onMemberWarning : undefined}
                      onRemoveMember={canManageMembers ? onMemberRemove : undefined}
                      size="compact"
                    />
                  </li>
                ))}
                {joinRequests.map((request) => (
                  <li
                    key={`request-${request.id}`}
                    className="flex min-h-[56px] items-center justify-between gap-3 max-sm:flex-wrap"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--theme-selected,#eaf1ff)] text-[16px] font-semibold text-[var(--theme-link,#2563eb)] max-sm:size-8 max-sm:text-[14px]">
                        {request.nickname.slice(0, 1)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-medium">{request.nickname}</p>
                        <p className="text-[12px] text-[var(--theme-muted,#6b7280)]">새로운 팀원 · 가입 신청</p>
                      </div>
                    </div>
                    <div className="ml-auto flex shrink-0 gap-2">
                      <button
                        type="button"
                        disabled={saving || !canManageMembers || !onReviewJoinRequest}
                        onClick={() => void onReviewJoinRequest?.(request.id, true)}
                        className={`h-9 cursor-pointer rounded-[6px] theme-primary bg-[#2563eb] px-3 text-[13px] font-medium text-white hover:bg-[#1d4ed8] disabled:cursor-wait disabled:opacity-50 ${commonStyles.focus}`}
                      >
                        승인
                      </button>
                      <button
                        type="button"
                        disabled={saving || !canManageMembers || !onReviewJoinRequest}
                        onClick={() => void onReviewJoinRequest?.(request.id, false)}
                        className={`h-9 cursor-pointer rounded-[6px] border border-[var(--theme-border,#e3e6eb)] bg-[var(--theme-surface,#fff)] px-3 text-[13px] font-medium text-[var(--theme-muted,#6b7280)] hover:bg-[var(--theme-hover,#f6f7f9)] disabled:cursor-wait disabled:opacity-50 ${commonStyles.focus}`}
                      >
                        거부
                      </button>
                    </div>
                  </li>
                ))}
                {members.length === 0 && joinRequests.length === 0 && (
                  <li className="text-[16px] text-[var(--theme-muted,#6b7280)]">아직 등록된 팀 멤버가 없습니다.</li>
                )}
              </ul>
              {canTransferLeadership && (
                <div className="contents">
                  <Divider />
                  <div className="flex flex-col gap-4 px-[10px] max-sm:px-0">
                    <div className="flex flex-col gap-[6px]">
                      <h3 className="text-[20px] font-medium text-[var(--theme-text,#000)]">팀장 이관</h3>
                      <p className="text-[14px] text-[var(--theme-muted,#6b7280)]">
                        새 팀장을 지정하면 팀 권한이 즉시 변경됩니다.
                      </p>
                    </div>
                    <label className="flex flex-col gap-2 text-[14px] font-medium">
                      이관 대상
                      <select
                        value={transferTargetId}
                        disabled={saving}
                        onChange={(event) => setSelectedTransferTargetId(event.currentTarget.value)}
                        className={`h-11 rounded-[6px] border border-[var(--theme-control-border,#e3e6eb)] bg-[var(--theme-surface,#fff)] px-3 ${commonStyles.focus}`}
                      >
                        <option value="">팀원을 선택해 주세요</option>
                        {transferCandidates.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.name} · {member.role}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      disabled={saving || !transferTargetId}
                      onClick={() => {
                        const target = members.find((member) => member.id === transferTargetId)
                        if (
                          target &&
                          window.confirm(`${target.name}님에게 팀장을 이관하시겠어요?`)
                        ) {
                          void onTransferRequest(target.id)
                        }
                      }}
                      className={`w-max cursor-pointer rounded-[8px] theme-primary bg-[#2563eb] px-5 py-3 text-[14px] font-semibold text-white hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50 ${commonStyles.focus}`}
                    >
                      팀장 이관 확인
                    </button>
                    <Divider />
                  </div>
                </div>
              )}
            </div>
          )}
          {statusMessage && (
            <InlineFeedback
              message={statusMessage}
              tone="info"
              variant="inline"
              className="px-[10px] text-[14px]"
            />
          )}
          {saveError && (
            <InlineFeedback
              ref={saveErrorRef}
              tabIndex={-1}
              message={saveError}
              className={`mx-[10px] px-[12px] py-[14px] text-[16px] leading-[24px] font-medium ${commonStyles.focus}`}
            />
          )}
          {closeNotice && (
            <InlineFeedback
              message={closeNotice}
              tone="warning"
              className="mx-[10px] px-[12px] py-[14px] text-[16px] leading-[24px] font-medium"
            />
          )}
          <footer
            ref={footerRef}
            className="flex items-center justify-end gap-[12px] max-sm:flex-col-reverse max-sm:items-stretch"
          >
            <button
              type="button"
              disabled={saving}
              onClick={cancelChanges}
              className={`flex h-[44px] cursor-pointer items-center justify-center rounded-[8px] border border-[var(--theme-border,#e3e6eb)] bg-[var(--theme-surface,#fff)] px-[20px] text-[16px] leading-[normal] font-medium tracking-[-0.04em] enabled:hover:bg-[var(--theme-hover,#f6f7f9)] disabled:cursor-wait ${commonStyles.focus}`}
            >
              취소
            </button>
            {canEditDetails && (
              <TeamCreateButton
                type="button"
                disabled={saving}
                onClick={saveChanges}
                className="max-sm:w-full"
              >
                {saving ? '저장 중' : '변경사항 저장'}
              </TeamCreateButton>
            )}
          </footer>
        </div>
      </form>
    </dialog>
  )
}

export default function TeamSettingsDialog({ open, ...props }: TeamSettingsDialogProps) {
  return open ? <SettingsContent {...props} /> : null
}
