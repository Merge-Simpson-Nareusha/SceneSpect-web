import { useId } from 'react'
import styles from './VideoUploadProgress.module.css'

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
  const percent = totalBytes ? Math.floor((confirmedBytes * 100) / totalBytes) : 0
  const label = registering
    ? registrationLabel
    : percent === 100
      ? '영상 업로드를 완료하는 중입니다.'
      : '영상 업로드 중'

  return (
    <div className="space-y-2.5">
      <p
        id={labelId}
        role="status"
        className="flex min-h-5 items-baseline justify-between gap-3 text-[13px] leading-5"
      >
        <span className="font-medium text-[var(--theme-muted,#555f6e)]">{label}</span>
        {!registering && (
          <span className="shrink-0 font-semibold text-[var(--theme-link,#1d4ed8)] tabular-nums">
            {percent}%
          </span>
        )}
      </p>
      <progress
        aria-hidden={registering || undefined}
        aria-labelledby={registering ? undefined : labelId}
        value={registering ? totalBytes || 1 : confirmedBytes}
        max={totalBytes || 1}
        className={styles.track}
      />
    </div>
  )
}
