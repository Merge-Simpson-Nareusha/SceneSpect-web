import { useEffect, useId, useRef, useState } from 'react'
import { commonStyles } from '../common/styles'
import uploadIcon from '../../assets/icons/project-work/upload.svg'
import { getApiErrorMessage } from '../../services/api'

type ProjectCreateDialogProps = {
  open: boolean
  teamName: string
  onClose: () => void
  onCreate?: (input: ProjectCreateInput) => void | Promise<void>
}

export type ProjectCreateInput = {
  name: string
  description: string
  video: File
  thumbnail: File | null
  visibility: 'team' | 'members'
}

export default function ProjectCreateDialog({
  open,
  teamName,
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
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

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

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => {
        if (saving) event.preventDefault()
        else onClose()
      }}
      className="m-auto max-h-[calc(100svh-32px)] w-[min(850px,calc(100%-32px))] overflow-y-auto rounded-[10px] border-0 bg-white p-0 text-[#16181d] shadow-xl backdrop:bg-[#16181d]/45"
    >
      <form
        className="p-6 sm:p-8"
        aria-busy={saving}
        onSubmit={async (event) => {
          event.preventDefault()
          if (saving || !onCreate || !name.trim() || !video) return
          setSaving(true)
          setSaveError('')
          try {
            await onCreate({
              name: name.trim(),
              description: description.trim(),
              video,
              thumbnail,
              visibility,
            })
            onClose()
          } catch (error) {
            setSaveError(
              getApiErrorMessage(error, '프로젝트를 만들지 못했습니다. 다시 시도해 주세요.'),
            )
          } finally {
            setSaving(false)
          }
        }}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#e4e7eb] pb-4">
          <div>
            <h2 id={titleId} className="text-[27px] font-semibold">
              새 프로젝트
            </h2>
            <p className="mt-1 text-[13px] text-[#555f6e]">{teamName} / 새 프로젝트</p>
          </div>
          <button
            type="button"
            aria-label="닫기"
            onClick={onClose}
            disabled={saving}
            className={`rounded-[5px] px-2 text-[27px] text-[#555f6e] ${commonStyles.focus}`}
          >
            ×
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <label className="block text-[15px] font-semibold">
            프로젝트 이름
            <input
              ref={nameRef}
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={100}
              placeholder="프로젝트 이름을 입력해 주세요"
              className={`mt-2 block h-12 w-full rounded-[6px] border border-[#e4e7eb] px-4 text-[14px] font-normal placeholder:text-[#929ba9] ${commonStyles.focus}`}
            />
          </label>
          <label className="block text-[15px] font-semibold">
            프로젝트 설명{' '}
            <span className="float-right text-[13px] font-normal text-[#929ba9]">선택</span>
            <input
              type="text"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={8000}
              placeholder="어떤 영상을 작업하는 프로젝트인가요?"
              className={`mt-2 block h-[54px] w-full rounded-[6px] border border-[#e4e7eb] px-4 text-[14px] font-normal placeholder:text-[#929ba9] ${commonStyles.focus}`}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <FileField
              label="영상 파일"
              required
              file={video}
              accept="video/mp4,.mp4"
              hint="MP4 영상 · 서버 용량 제한 적용"
              onChange={setVideo}
            />
            <FileField
              label="썸네일 이미지"
              file={thumbnail}
              accept="image/jpeg,image/png,.jpg,.jpeg,.png"
              hint="JPEG 또는 PNG · 16:9 권장"
              onChange={setThumbnail}
            />
          </div>
          <fieldset>
            <legend className="text-[15px] font-semibold">볼 수 있는 사람</legend>
            <p className="mt-1 text-[12px] text-[#555f6e]">
              프로젝트를 볼 수 있는 대상을 선택하세요.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {(
                [
                  ['team', '팀 전체'],
                  ['members', '선택한 멤버'],
                ] as const
              ).map(([value, label]) => (
                <label
                  key={value}
                  className={`flex min-h-[57px] cursor-pointer items-center gap-3 rounded-[7px] border px-4 text-[14px] ${visibility === value ? 'border-[#a9c6ff] bg-[#eff5ff] text-[#2563eb]' : 'border-[#e4e7eb]'}`}
                >
                  <input
                    type="radio"
                    name="project-visibility"
                    value={value}
                    checked={visibility === value}
                    onChange={() => setVisibility(value)}
                    className="accent-[#2563eb]"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <p className="text-[12px] text-[#555f6e]">
            공개 범위 및 멤버별 접근 권한은 팀 정책 확정 후 적용됩니다.
          </p>
        </div>
        {saveError && (
          <p
            role="alert"
            className="mt-4 rounded-[7px] border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13px] text-[#b42318]"
          >
            {saveError}
          </p>
        )}
        <div className="mt-8 flex flex-wrap items-center justify-end gap-2 border-t border-[#e4e7eb] pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className={`h-[45px] rounded-[7px] border border-[#e4e7eb] px-6 text-[14px] font-semibold ${commonStyles.focus}`}
          >
            취소
          </button>
          <button
            type="submit"
            disabled={saving || !onCreate || !name.trim() || !video}
            className="h-[45px] rounded-[7px] bg-[#2563eb] px-6 text-[14px] font-semibold text-white enabled:cursor-pointer enabled:hover:bg-[#3d7af2] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? '프로젝트 저장 중…' : '프로젝트 만들기'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

type FileFieldProps = {
  label: string
  file: File | null
  accept: string
  hint: string
  required?: boolean
  onChange: (file: File | null) => void
}

function FileField({ label, file, accept, hint, required, onChange }: FileFieldProps) {
  const id = useId()
  const [error, setError] = useState('')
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
    onChange(next)
  }
  return (
    <div>
      <div className="flex justify-between text-[15px] font-semibold">
        <label htmlFor={id}>{label}</label>
        <span className="text-[13px] font-normal text-[#929ba9]">{required ? '필수' : '선택'}</span>
      </div>
      <div className="mt-2 rounded-[7px] border border-[#e4e7eb] p-3">
        <label
          htmlFor={id}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault()
            handleFile(event.dataTransfer.files[0] ?? null)
          }}
          className="flex min-h-[111px] cursor-pointer flex-col items-center justify-center gap-1 rounded-[7px] bg-[#f8fafc] px-3 text-center text-[14px] font-medium"
        >
          <img src={uploadIcon} alt="" width="23" height="23" />
          <span className="max-w-full truncate">
            {file ? file.name : `${label} ${required ? '업로드' : '등록'}`}
          </span>
          <span className="text-[12px] font-normal text-[#555f6e]">
            {file
              ? '다른 파일을 선택할 수 있습니다'
              : `${required ? '파일' : '이미지'}을 끌어놓거나 선택하세요`}
          </span>
        </label>
        <input
          id={id}
          type="file"
          accept={accept}
          className="sr-only"
          onChange={(event) => handleFile(event.target.files?.[0] ?? null)}
        />
        <div className="flex min-h-[32px] items-center justify-between gap-2 pt-3 text-[11px] text-[#555f6e]">
          <span>{hint}</span>
          <label
            htmlFor={id}
            className="cursor-pointer rounded-[7px] border border-[#e4e7eb] px-3 py-1 font-semibold text-[#16181d]"
          >
            파일 선택
          </label>
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-1 text-[12px] text-[#b42318]">
          {error}
        </p>
      )}
    </div>
  )
}
