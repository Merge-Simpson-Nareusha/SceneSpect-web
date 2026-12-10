import { useId } from 'react'

type VideoUploadProgressProps = {
  confirmedBytes: number
  totalBytes: number
  registering: boolean
  registrationLabel: string
}

export default function VideoUploadProgress({
  confirmedBytes,
  totalBytes,
  registering,
  registrationLabel,
}: VideoUploadProgressProps) {
  const labelId = useId()
  const percent = totalBytes ? Math.floor((confirmedBytes / totalBytes) * 100) : 0

  return (
    <div className="space-y-1.5 text-[13px] text-[var(--theme-muted,#555f6e)]">
      <p id={labelId} role="status">
        {registering
          ? registrationLabel
          : confirmedBytes === totalBytes && totalBytes > 0
            ? '영상 업로드를 완료하는 중입니다.'
            : `영상 업로드 중 · ${percent}%`}
      </p>
      {!registering && (
        <progress
          aria-labelledby={labelId}
          value={confirmedBytes}
          max={totalBytes || 1}
          className="block h-2 w-full accent-[var(--theme-focus,#2563eb)]"
        />
      )}
    </div>
  )
}
