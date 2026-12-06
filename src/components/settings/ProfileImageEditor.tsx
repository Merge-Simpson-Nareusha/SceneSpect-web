import { useEffect, useId, useRef, useState } from 'react'
import avatarEdit from '../../assets/icons/team/avatar-edit.svg'
import { ApiError, getApiErrorMessage } from '../../services/api'
import { commonStyles } from '../common/styles'

export type SaveProfileImage = (
  file: File,
  uploadedUrl: string | undefined,
  onUploaded: (url: string) => void,
) => Promise<void>

type Position = { x: number; y: number }
type ImageSize = { width: number; height: number }
type Crop = { scale: number; center: Position }
const initialCrop: Crop = { scale: 1, center: { x: 0.5, y: 0.5 } }

function getCropBounds({ width, height }: ImageSize, { scale, center }: Crop) {
  const side = Math.min(width, height) * scale
  return { left: width * center.x - side / 2, top: height * center.y - side / 2, side }
}

function constrainCenter({ width, height }: ImageSize, { scale, center }: Crop): Position {
  const halfSide = (Math.min(width, height) * scale) / 2
  const x = halfSide / width
  const y = halfSide / height
  return {
    x: Math.min(1 - x, Math.max(x, center.x)),
    y: Math.min(1 - y, Math.max(y, center.y)),
  }
}

function cropImage(image: HTMLImageElement, crop: Crop, type: string) {
  const { naturalWidth: width, naturalHeight: height } = image
  const { left, top, side } = getCropBounds({ width, height }, crop)
  const outputSize = Math.max(1, Math.min(512, Math.floor(side)))
  const canvas = document.createElement('canvas')
  canvas.width = outputSize
  canvas.height = outputSize
  const context = canvas.getContext('2d')
  if (!context) throw new Error('이미지를 자를 수 없습니다.')
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, left, top, side, side, 0, 0, outputSize, outputSize)
  return new Promise<File>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob)
          resolve(
            new File([blob], blob.type === 'image/jpeg' ? 'profile.jpg' : 'profile.png', {
              type: blob.type,
            }),
          )
        else reject(new Error('이미지를 저장할 수 없습니다.'))
      },
      type,
      0.9,
    )
  })
}

const minCropScale = 1 / 3
const resizeHandles = [
  { x: -1, y: -1, placement: 'top-0 left-0 cursor-nwse-resize', dot: 'size-3.5' },
  { x: 0, y: -1, placement: 'top-0 left-1/2 cursor-ns-resize', dot: 'h-1.5 w-5' },
  { x: 1, y: -1, placement: 'top-0 left-full cursor-nesw-resize', dot: 'size-3.5' },
  { x: -1, y: 0, placement: 'top-1/2 left-0 cursor-ew-resize', dot: 'h-5 w-1.5' },
  { x: 1, y: 0, placement: 'top-1/2 left-full cursor-ew-resize', dot: 'h-5 w-1.5' },
  { x: -1, y: 1, placement: 'top-full left-0 cursor-nesw-resize', dot: 'size-3.5' },
  { x: 0, y: 1, placement: 'top-full left-1/2 cursor-ns-resize', dot: 'h-1.5 w-5' },
  { x: 1, y: 1, placement: 'top-full left-full cursor-nwse-resize', dot: 'size-3.5' },
]
const control = `rounded-md border border-[var(--theme-border,#e4e8ef)] px-3 py-2 text-sm font-medium disabled:opacity-50 ${commonStyles.focus}`

function CropDialog({
  onSave,
  onClose,
}: {
  onSave: SaveProfileImage
  onClose: (saved: boolean) => void
}) {
  const titleId = useId()
  const helpId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const photo = useRef<HTMLDivElement>(null)
  const selection = useRef<HTMLDivElement>(null)
  const keyboardHelpId = useId()
  const input = useRef<HTMLInputElement>(null)
  const image = useRef<HTMLImageElement>(null)
  const pointers = useRef(new Map<number, Position>())
  const movePointer = useRef<number | null>(null)
  const resize = useRef<{
    id: number
    start: Position
    direction: Position
    scale: number
    shortSide: number
  } | null>(null)
  const saveInProgress = useRef(false)
  const prepared = useRef<{ file: File; url?: string } | null>(null)
  const [imageSource, setImageSource] = useState<{ url: string; type: string }>()
  const [imageSize, setImageSize] = useState<ImageSize>()
  const [crop, setCrop] = useState(initialCrop)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const longSide = imageSize ? Math.max(imageSize.width, imageSize.height) : 1
  const bounds = imageSize && getCropBounds(imageSize, crop)
  const cropBounds =
    imageSize && bounds
      ? {
          left: `${(bounds.left / imageSize.width) * 100}%`,
          top: `${(bounds.top / imageSize.height) * 100}%`,
          width: `${(bounds.side / imageSize.width) * 100}%`,
          height: `${(bounds.side / imageSize.height) * 100}%`,
        }
      : undefined

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  useEffect(() => {
    if (imageSource) return () => URL.revokeObjectURL(imageSource.url)
  }, [imageSource])

  useEffect(() => {
    const active = document.activeElement
    if (imageSize && (active === dialog.current || !dialog.current?.contains(active))) {
      frame.current?.focus()
    }
  }, [imageSize])

  const chooseImage = (file: File) => {
    const type =
      file.type ||
      (/\.jpe?g$/i.test(file.name) ? 'image/jpeg' : /\.png$/i.test(file.name) ? 'image/png' : '')
    if (type !== 'image/jpeg' && type !== 'image/png') {
      setError('JPEG 또는 PNG 사진을 선택해 주세요.')
      return
    }
    prepared.current = null
    pointers.current.clear()
    movePointer.current = null
    resize.current = null
    setImageSource({ url: URL.createObjectURL(file), type })
    setImageSize(undefined)
    setCrop(initialCrop)
    setError('')
  }

  const changeSize = (adjust: (previous: number) => number) => {
    if (!imageSize) return
    prepared.current = null
    setCrop((previous) => {
      const next = {
        ...previous,
        scale: Math.min(1, Math.max(minCropScale, adjust(previous.scale))),
      }
      return { ...next, center: constrainCenter(imageSize, next) }
    })
  }

  const moveSelection = (dx: number, dy: number) => {
    const displayedPhoto = photo.current?.getBoundingClientRect()
    if (!imageSize || !displayedPhoto?.width || !displayedPhoto.height) return
    const x = dx / displayedPhoto.width
    const y = dy / displayedPhoto.height
    prepared.current = null
    setCrop((previous) => {
      const next = {
        ...previous,
        center: { x: previous.center.x + x, y: previous.center.y + y },
      }
      return { ...next, center: constrainCenter(imageSize, next) }
    })
  }

  const close = (saved = false) => {
    dialog.current?.close()
    onClose(saved)
  }

  const save = async () => {
    if (!image.current || !imageSource || !imageSize || saveInProgress.current) return
    saveInProgress.current = true
    setSaving(true)
    setError('')
    try {
      const upload = prepared.current ?? {
        file: await cropImage(image.current, crop, imageSource.type),
      }
      prepared.current = upload
      await onSave(upload.file, upload.url, (url) => {
        upload.url = url
      })
      close(true)
    } catch (reason) {
      setError(
        reason instanceof ApiError && reason.status === 413
          ? '이미지 용량 제한을 초과했어요. 다른 사진을 선택해 주세요.'
          : getApiErrorMessage(reason, '프로필 이미지를 저장하지 못했습니다.'),
      )
    } finally {
      saveInProgress.current = false
      setSaving(false)
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-describedby={helpId}
      onCancel={(event) => {
        event.preventDefault()
        if (!saving) close()
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(440px,calc(100%-2rem))] max-w-none overflow-y-auto rounded-xl border border-[var(--theme-border,#e4e8ef)] bg-[var(--theme-surface,#fff)] p-5 text-[var(--theme-text,#171a21)] shadow-xl backdrop:bg-black/60 sm:p-6"
    >
      <h2 id={titleId} className="text-xl font-semibold">
        프로필 이미지 변경
      </h2>
      <p id={helpId} className="mt-2 text-sm text-[var(--theme-muted,#6e7887)]">
        선택 영역 안을 끌어 위치를 옮기고, 손잡이를 끌어 크기를 조절하세요.
      </p>
      <div className="my-4">
        <input
          ref={input}
          hidden
          type="file"
          accept="image/jpeg,image/png"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (file) chooseImage(file)
          }}
        />
        <div
          ref={frame}
          role="group"
          aria-label="1:1 자르기 미리보기"
          aria-describedby={imageSize ? keyboardHelpId : undefined}
          tabIndex={imageSize && !saving ? 0 : undefined}
          className={`relative mx-auto grid aspect-square w-full max-w-[min(100%,352px,48dvh)] place-items-center rounded-xl border border-[var(--theme-border,#e4e8ef)] bg-[var(--theme-raised,#f5f7fb)] ${imageSize ? 'touch-none' : ''} ${commonStyles.focus}`}
          onPointerDown={(event) => {
            const active = pointers.current
            const isSelection = event.target === selection.current
            if (
              !imageSize ||
              saving ||
              resize.current ||
              event.button !== 0 ||
              (!isSelection && event.pointerType !== 'touch') ||
              active.size >= 2
            )
              return
            if (isSelection && active.size === 0) movePointer.current = event.pointerId
            active.set(event.pointerId, { x: event.clientX, y: event.clientY })
            event.currentTarget.setPointerCapture(event.pointerId)
          }}
          onPointerMove={(event) => {
            if (saving) return
            const activeResize = resize.current
            if (activeResize?.id === event.pointerId) {
              const { start, direction, scale, shortSide } = activeResize
              const distance =
                (event.clientX - start.x) * direction.x + (event.clientY - start.y) * direction.y
              const axes = Math.abs(direction.x) + Math.abs(direction.y)
              const nextSize = scale + (2 * distance) / (axes * shortSide)
              changeSize(() => nextSize)
              return
            }
            const active = pointers.current
            const previous = active.get(event.pointerId)
            if (!previous) return
            const next = { x: event.clientX, y: event.clientY }
            active.set(event.pointerId, next)
            if (active.size === 1) {
              if (movePointer.current === event.pointerId)
                moveSelection(next.x - previous.x, next.y - previous.y)
              return
            }
            const other = [...active.entries()].find(([id]) => id !== event.pointerId)?.[1]
            if (!other) return
            const before = Math.hypot(previous.x - other.x, previous.y - other.y)
            const after = Math.hypot(next.x - other.x, next.y - other.y)
            if (before > 0 && after > 0) changeSize((scale) => scale * (after / before))
          }}
          onLostPointerCapture={(event) => {
            pointers.current.delete(event.pointerId)
            if (movePointer.current === event.pointerId) movePointer.current = null
            if (resize.current?.id === event.pointerId) resize.current = null
          }}
          onKeyDown={(event) => {
            if (!imageSize || saving || event.target !== event.currentTarget) return
            if (['+', '=', '-'].includes(event.key)) {
              event.preventDefault()
              changeSize((scale) => scale + (event.key === '-' ? -0.05 : 0.05))
              return
            }
            const step = event.shiftKey ? 20 : 5
            const directions: Record<string, [number, number]> = {
              ArrowLeft: [-step, 0],
              ArrowRight: [step, 0],
              ArrowUp: [0, -step],
              ArrowDown: [0, step],
            }
            const direction = directions[event.key]
            if (!direction) return
            event.preventDefault()
            moveSelection(...direction)
          }}
        >
          {imageSource ? (
            <div className="absolute inset-4 grid place-items-center">
              <div
                ref={photo}
                className="relative"
                style={{
                  width: imageSize ? `${(imageSize.width / longSide) * 100}%` : '100%',
                  height: imageSize ? `${(imageSize.height / longSide) * 100}%` : '100%',
                }}
              >
                <img
                  key={imageSource.url}
                  ref={image}
                  src={imageSource.url}
                  alt="편집 중인 프로필 사진"
                  draggable={false}
                  onLoad={(event) =>
                    setImageSize({
                      width: event.currentTarget.naturalWidth,
                      height: event.currentTarget.naturalHeight,
                    })
                  }
                  onError={() => {
                    setImageSource(undefined)
                    setImageSize(undefined)
                    setError('사진을 열 수 없습니다. 다른 이미지를 선택해 주세요.')
                  }}
                  className="pointer-events-none absolute inset-0 size-full rounded-sm object-contain select-none"
                />
                {imageSize && (
                  <>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 overflow-hidden rounded-sm"
                    >
                      <div
                        className="absolute shadow-[0_0_0_480px_rgba(19,31,54,0.48)]"
                        style={cropBounds}
                      />
                    </div>
                    <div
                      ref={selection}
                      aria-hidden="true"
                      className={`absolute outline-2 -outline-offset-1 outline-[var(--theme-focus,#2962ff)] ${saving ? 'pointer-events-none' : 'cursor-move'}`}
                      style={cropBounds}
                    >
                      {!saving &&
                        resizeHandles.map((handle) => (
                          <div
                            key={handle.placement}
                            className={`pointer-events-auto absolute grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center ${handle.placement}`}
                            onPointerDown={(event) => {
                              const bounds = photo.current?.getBoundingClientRect()
                              if (
                                !bounds ||
                                event.button !== 0 ||
                                resize.current ||
                                pointers.current.size > 0
                              )
                                return
                              event.preventDefault()
                              resize.current = {
                                id: event.pointerId,
                                start: { x: event.clientX, y: event.clientY },
                                direction: handle,
                                scale: crop.scale,
                                shortSide: Math.min(bounds.width, bounds.height),
                              }
                              event.currentTarget.setPointerCapture(event.pointerId)
                            }}
                          >
                            <span
                              className={`pointer-events-none rounded-full border border-[var(--theme-focus,#2962ff)] bg-[var(--theme-surface,#fff)] shadow-sm ${handle.dot}`}
                            />
                          </div>
                        ))}
                    </div>
                    <span id={keyboardHelpId} className="sr-only">
                      방향키로 선택 영역을 옮기고 더하기와 빼기 키로 크기를 조절할 수 있어요.
                    </span>
                  </>
                )}
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => input.current?.click()}
              className={`rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1d4ed8] ${commonStyles.focus}`}
            >
              사진 선택
            </button>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="mb-3 text-sm text-[var(--theme-danger,#b42318)]">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {imageSource && (
          <button
            type="button"
            disabled={saving}
            onClick={() => input.current?.click()}
            className={control}
          >
            다른 사진 선택
          </button>
        )}
        <div className="ml-auto flex flex-wrap gap-2">
          <button type="button" disabled={saving} onClick={() => close()} className={control}>
            취소
          </button>
          <button
            type="button"
            disabled={saving || !imageSize}
            onClick={() => void save()}
            className={`rounded-md theme-primary bg-[#2563eb] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50 ${commonStyles.focus}`}
          >
            {saving ? '저장 중…' : '저장'}
          </button>
        </div>
      </div>
    </dialog>
  )
}

export default function ProfileImageEditor({
  avatarUrl,
  initial,
  onSave,
  disabled,
  className,
}: {
  avatarUrl?: string | null
  initial: string
  onSave?: SaveProfileImage
  disabled?: boolean
  className: string
}) {
  const [open, setOpen] = useState(false)
  const [saved, setSaved] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const avatarClassName = `grid shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--theme-selected,#edf2ff)] font-semibold text-[var(--theme-link,#2864e9)] ${className}`
  const avatar = avatarUrl ? (
    <img src={avatarUrl} alt="" className="size-full object-cover" />
  ) : (
    initial
  )

  if (!onSave)
    return (
      <div aria-hidden="true" className={avatarClassName}>
        {avatar}
      </div>
    )

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-label="프로필 이미지 변경"
        aria-haspopup="dialog"
        disabled={disabled}
        className={`group relative ${avatarClassName} ${commonStyles.focus}`}
        onClick={() => {
          setSaved(false)
          setOpen(true)
        }}
      >
        <span aria-hidden="true" className="contents">
          {avatar}
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 grid place-items-center bg-black/50 opacity-0 transition-opacity group-focus-visible:opacity-100 group-enabled:group-hover:opacity-100 motion-reduce:transition-none"
        >
          <img src={avatarEdit} alt="" className="w-[42%]" />
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-1 bottom-1 hidden size-6 place-items-center rounded-full bg-black/70 group-enabled:[@media(hover:none)]:grid"
        >
          <img src={avatarEdit} alt="" className="size-3.5" />
        </span>
      </button>
      {saved && (
        <p role="status" className="sr-only">
          프로필 이미지를 저장했어요.
        </p>
      )}
      {open && (
        <CropDialog
          onSave={onSave}
          onClose={(didSave) => {
            setOpen(false)
            setSaved(didSave)
            trigger.current?.focus()
          }}
        />
      )}
    </>
  )
}
