import { useEffect, useId, useRef, useState } from 'react'
import { commonStyles } from '../common/styles'
import { getApiErrorMessage } from '../../services/api'
import { getTeamMembers, type ApiTeamMember, type ApiTeamRole } from '../../services/teams'
import type { VideoUploadOptions } from '../../services/projects'
import VideoUploadProgress from './VideoUploadProgress'
import uploadIcon from '../../assets/icons/project-work/upload.svg'

type ProjectCreateDialogProps = {
  open: boolean
  teamId?: string
  teamRole?: ApiTeamRole
  currentUserId?: string
  previewMembers?: ApiTeamMember[]
  onClose: () => void
  onCreate?: ProjectCreateHandler
}

export type ProjectCreateInput = {
  name: string
  description: string
  video: File
  thumbnail: File | null
  visibility: 'team' | 'members'
  selectedMemberIds: string[]
}

export type ProjectCreateHandler = (
  input: ProjectCreateInput,
  upload: VideoUploadOptions & { onRegister: () => void },
) => void | Promise<void>

const isSupportedImage = (file: File) =>
  file.type === 'image/jpeg' || file.type === 'image/png' || /\.(jpe?g|png)$/i.test(file.name)

export default function ProjectCreateDialog({
  open,
  teamId,
  teamRole,
  currentUserId,
  previewMembers,
  onClose,
  onCreate,
}: ProjectCreateDialogProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [video, setVideo] = useState<File | null>(null)
  const [thumbnail, setThumbnail] = useState<File | null>(null)
  const [visibility, setVisibility] = useState<'team' | 'members'>('team')
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([])
  const [memberResult, setMemberResult] = useState<
    { teamId: string; members: ApiTeamMember[]; error: string } | undefined
  >()
  const membersLoading = Boolean(teamId && memberResult?.teamId !== teamId)
  const membersError = memberResult && memberResult.teamId === teamId ? memberResult.error : ''
  const visibleMembers =
    teamId && memberResult && memberResult.teamId === teamId
      ? memberResult.members
      : (previewMembers ?? [])
  const selectableMembers = visibleMembers.filter((member) => member.userId !== currentUserId)
  const canSelectMembers = !teamId || teamRole === 'LEADER' || teamRole === 'DEPUTY'
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const uploadController = useRef<AbortController | null>(null)
  const [confirmedBytes, setConfirmedBytes] = useState(0)
  const [registering, setRegistering] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  useEffect(() => () => uploadController.current?.abort(), [])

  const cancel = () => {
    if (!saving) onClose()
    else if (!registering && !cancelling) {
      setCancelling(true)
      uploadController.current?.abort()
    }
  }

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      nameRef.current?.focus()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    if (!open || !teamId) return
    let active = true
    getTeamMembers(teamId).then(
      ({ members: loaded }) => {
        if (active) {
          setMemberResult({ teamId, members: loaded, error: '' })
        }
      },
      (error: unknown) => {
        if (active)
          setMemberResult({
            teamId,
            members: [],
            error: getApiErrorMessage(error, '팀원 목록을 불러오지 못했습니다.'),
          })
      },
    )
    return () => {
      active = false
    }
  }, [open, teamId])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        if (!saving) return
        event.preventDefault()
        cancel()
      }}
      onClose={onClose}
      className="m-auto max-h-[calc(100svh-32px)] w-[min(850px,calc(100%-32px))] overflow-hidden rounded-[10px] border-0 bg-[var(--theme-surface,#fff)] p-0 text-[var(--theme-text,#16181d)] shadow-xl backdrop:bg-[#16181d]/45"
    >
      <form
        className="flex max-h-[calc(100svh-32px)] flex-col"
        onSubmit={async (event) => {
          event.preventDefault()
          if (uploadController.current || !onCreate || !name.trim() || !video) return
          if (
            visibility === 'members' &&
            (!canSelectMembers || selectedMemberIds.length === 0 || membersLoading || membersError)
          )
            return
          if (thumbnail && !isSupportedImage(thumbnail)) {
            setSaveError('썸네일은 JPG 또는 PNG 이미지를 선택해 주세요.')
            return
          }
          const controller = new AbortController()
          uploadController.current = controller
          setSaving(true)
          setSaveError('')
          setConfirmedBytes(0)
          try {
            await onCreate(
              {
                name: name.trim(),
                description: description.trim(),
                video,
                thumbnail,
                visibility,
                selectedMemberIds,
              },
              {
                signal: controller.signal,
                onProgress: setConfirmedBytes,
                onRegister: () => setRegistering(true),
              },
            )
            if (!controller.signal.aborted) onClose()
          } catch (error) {
            if (!controller.signal.aborted) {
              setSaveError(getApiErrorMessage(error, '프로젝트를 만들지 못했습니다.'))
            }
          } finally {
            uploadController.current = null
            setSaving(false)
            setRegistering(false)
            setCancelling(false)
          }
        }}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--theme-border,#e4e7eb)] px-6 py-5 sm:px-8">
          <h2 id={titleId} className="text-[27px] font-semibold">
            새 프로젝트
          </h2>
          <button
            type="button"
            aria-label="닫기"
            disabled={saving}
            onClick={onClose}
            className={`rounded-[5px] px-2 text-[27px] text-[var(--theme-muted,#555f6e)] ${commonStyles.focus}`}
          >
            ×
          </button>
        </div>

        <div className="min-h-0 space-y-6 overflow-y-auto px-6 py-6 sm:px-8">
          <label className="block text-[15px] font-semibold">
            프로젝트 이름{' '}
            <span aria-label="필수" className="text-[var(--theme-danger,#ef4444)]">
              *
            </span>
            <input
              ref={nameRef}
              type="text"
              disabled={saving}
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={100}
              placeholder="프로젝트 이름을 입력해 주세요"
              className={`mt-2 block h-12 w-full rounded-[6px] border border-[var(--theme-border,#e4e7eb)] px-4 text-[14px] font-normal placeholder:text-[var(--theme-muted,#929ba9)] ${commonStyles.focus}`}
            />
          </label>
          <label className="block text-[15px] font-semibold">
            프로젝트 설명
            <input
              type="text"
              value={description}
              disabled={saving}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={8000}
              placeholder="어떤 영상을 작업하는 프로젝트인가요?"
              className={`mt-2 block h-[54px] w-full rounded-[6px] border border-[var(--theme-border,#e4e7eb)] px-4 text-[14px] font-normal placeholder:text-[var(--theme-muted,#929ba9)] ${commonStyles.focus}`}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <FileField
              label="영상 파일"
              required
              file={video}
              disabled={saving}
              accept="video/mp4"
              hint="MP4 영상 · 서버 용량 제한 적용"
              onChange={setVideo}
            />
            <FileField
              label="썸네일 이미지"
              file={thumbnail}
              disabled={saving}
              accept="image/jpeg,image/png"
              hint="16:9 이미지 권장 · JPG, PNG"
              onChange={setThumbnail}
            />
          </div>
          <fieldset>
            <legend className="text-[15px] font-semibold">볼 수 있는 사람</legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {(
                [
                  ['team', '팀 전체'],
                  ['members', '선택한 멤버'],
                ] as const
              ).map(([value, label]) => (
                <label
                  key={value}
                  className={`flex min-h-[57px] items-center gap-3 rounded-[7px] border px-4 text-[14px] ${value === 'members' && !canSelectMembers ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'} ${visibility === value ? 'border-[var(--theme-selected-border,#a9c6ff)] bg-[var(--theme-selected,#eff5ff)] text-[var(--theme-link,#2563eb)]' : 'border-[var(--theme-border,#e4e7eb)]'}`}
                >
                  <input
                    type="radio"
                    name="project-visibility"
                    value={value}
                    checked={visibility === value}
                    disabled={saving || (value === 'members' && !canSelectMembers)}
                    onChange={() => setVisibility(value)}
                    className="accent-[var(--theme-focus,#2563eb)]"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          {!canSelectMembers && (
            <p className="text-[12px] text-[var(--theme-muted,#555f6e)]">
              선택한 멤버 공개는 팀장과 부팀장만 설정할 수 있습니다.
            </p>
          )}
          {visibility === 'members' && (
            <fieldset disabled={saving} className="space-y-2">
              <legend className="text-[15px] font-semibold">팀원 선택</legend>
              {membersLoading ? (
                <p role="status" className="text-[13px] text-[var(--theme-muted,#555f6e)]">
                  팀원을 불러오는 중입니다.
                </p>
              ) : membersError ? (
                <p role="alert" className="text-[13px] text-[var(--theme-danger,#b42318)]">
                  {membersError}
                </p>
              ) : selectableMembers.length === 0 ? (
                <p className="text-[13px] text-[var(--theme-muted,#555f6e)]">선택할 팀원이 없습니다.</p>
              ) : (
                <div className="max-h-[172px] space-y-1 overflow-y-auto overscroll-contain rounded-[7px] border border-[var(--theme-border,#e4e7eb)] p-2">
                  {selectableMembers.map((member) => (
                    <label
                      key={member.userId}
                      className="flex cursor-pointer items-center gap-3 rounded-[5px] px-3 py-2 text-[14px] hover:bg-[var(--theme-canvas,#f8fafc)]"
                    >
                      <input
                        type="checkbox"
                        checked={selectedMemberIds.includes(member.userId)}
                        onChange={() =>
                          setSelectedMemberIds((current) =>
                            current.includes(member.userId)
                              ? current.filter((id) => id !== member.userId)
                              : [...current, member.userId],
                          )
                        }
                        className="accent-[var(--theme-focus,#2563eb)]"
                      />
                      <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--theme-selected,#eff5ff)] text-[var(--theme-link,#2563eb)]">
                        {member.avatarUrl ? (
                          <img src={member.avatarUrl} alt="" className="size-full object-cover" />
                        ) : (
                          member.nickname.slice(0, 1)
                        )}
                      </span>
                      <span>{member.nickname}</span>
                    </label>
                  ))}
                </div>
              )}
            </fieldset>
          )}
        </div>
        <div className="shrink-0 border-t border-[var(--theme-border,#e4e7eb)] bg-[var(--theme-surface,#fff)] px-6 py-4 sm:px-8">
          <div className={saving ? 'mb-3' : undefined}>
            {cancelling ? (
              <p role="status" className="text-[13px]">
                영상 업로드를 취소하는 중입니다.
              </p>
            ) : saving && video ? (
              <VideoUploadProgress
                confirmedBytes={confirmedBytes}
                totalBytes={video.size}
                registering={registering}
                registrationLabel="프로젝트를 등록하는 중입니다."
              />
            ) : null}
          </div>
          {saveError && (
            <p role="alert" className="mb-3 text-[13px] text-[var(--theme-danger,#b42318)]">
              {saveError}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={cancel}
              disabled={registering || cancelling}
              className={`h-[45px] rounded-[7px] border border-[var(--theme-border,#e4e7eb)] px-6 text-[14px] font-semibold ${commonStyles.focus}`}
            >
              {saving ? '업로드 취소' : '취소'}
            </button>
            <button
              type="submit"
              disabled={
                saving ||
                !onCreate ||
                !name.trim() ||
                !video ||
                (visibility === 'members' &&
                  (!canSelectMembers ||
                    selectedMemberIds.length === 0 ||
                    membersLoading ||
                    Boolean(membersError)))
              }
              className="h-[45px] rounded-[7px] theme-primary bg-[#2563eb] px-6 text-[14px] font-semibold text-white enabled:cursor-pointer enabled:hover:bg-[var(--theme-primary-hover,#3d7af2)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? '만드는 중...' : '프로젝트 만들기'}
            </button>
          </div>
        </div>
      </form>
    </dialog>
  )
}

type FileFieldProps = {
  label: string
  file: File | null
  disabled?: boolean
  accept: string
  hint: string
  required?: boolean
  onChange: (file: File | null) => void
}

function FileField({ label, file, accept, hint, required, disabled, onChange }: FileFieldProps) {
  const id = useId()
  const [error, setError] = useState('')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const previewUrlRef = useRef<string | null>(null)
  const isVideo = accept === 'video/mp4'

  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    },
    [],
  )

  const handleFile = (next: File | null) => {
    const normalizedName = next?.name.toLowerCase() ?? ''
    const isVideo = accept.startsWith('video/')
    const validVideo = next && (next.type === 'video/mp4' || normalizedName.endsWith('.mp4'))
    const validImage =
      next &&
      (next.type === 'image/jpeg' ||
        next.type === 'image/png' ||
        /\.(jpe?g|png)$/.test(normalizedName))
    if (next && !(isVideo ? validVideo : validImage)) {
      setError(isVideo ? 'MP4 영상 파일을 선택해 주세요.' : 'JPEG 또는 PNG 이미지를 선택해 주세요.')
      return
    }
    setError('')
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    previewUrlRef.current = next ? URL.createObjectURL(next) : null
    setPreviewUrl(previewUrlRef.current)
    onChange(next)
  }
  return (
    <div>
      <div className="flex justify-between text-[15px] font-semibold">
        <label htmlFor={id}>
          {label}{' '}
          {required && (
            <span aria-label="필수" className="text-[var(--theme-danger,#ef4444)]">
              *
            </span>
          )}
        </label>
      </div>
      <div className="mt-2 rounded-[7px] border border-[var(--theme-border,#e4e7eb)] p-3">
        <label
          htmlFor={id}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault()
            if (!disabled) handleFile(event.dataTransfer.files[0] ?? null)
          }}
          className={`relative flex min-h-[111px] cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-[7px] bg-[var(--theme-canvas,#f8fafc)] px-3 text-center text-[14px] font-medium ${disabled ? 'cursor-not-allowed' : ''}`}
        >
          {file && previewUrl ? (
            <>
              {isVideo ? (
                <video
                  src={previewUrl}
                  muted
                  playsInline
                  preload="metadata"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                  onLoadedMetadata={(event) => {
                    event.currentTarget.currentTime = Math.min(
                      0.1,
                      event.currentTarget.duration / 2,
                    )
                  }}
                />
              ) : (
                <img
                  src={previewUrl}
                  alt=""
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                />
              )}
              <span className="absolute inset-x-0 bottom-0 truncate bg-[#16181d]/70 px-3 py-2 text-left text-[12px] text-white">
                {file.name}
              </span>
            </>
          ) : (
            <>
              <img src={uploadIcon} alt="" className="theme-icon size-[23px] shrink-0" />
              <span>{`${label} ${required ? '업로드' : '등록'}`}</span>
              <span className="text-[12px] font-normal text-[var(--theme-muted,#555f6e)]">
                {required ? '파일을 끌어놓거나 선택하세요' : '이미지를 끌어놓거나 선택하세요'}
              </span>
            </>
          )}
        </label>
        <input
          id={id}
          type="file"
          disabled={disabled}
          accept={accept}
          className="sr-only"
          onChange={(event) => handleFile(event.target.files?.[0] ?? null)}
        />
        <div className="flex min-h-[32px] items-center justify-between gap-2 pt-3 text-[11px] text-[var(--theme-muted,#555f6e)]">
          <span>{hint}</span>
          <label
            htmlFor={id}
            className={`rounded-[7px] border border-[var(--theme-border,#e4e7eb)] px-3 py-1 font-semibold text-[var(--theme-text,#16181d)] ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
          >
            파일 선택
          </label>
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-1 text-[12px] text-[var(--theme-danger,#b42318)]">
          {error}
        </p>
      )}
    </div>
  )
}
