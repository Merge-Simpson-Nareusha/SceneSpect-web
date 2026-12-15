import { commonStyles } from '../common/styles'
import type { ProjectCreation } from '../../services/projectCreation'
import VideoUploadProgress from './VideoUploadProgress'

type PendingProjectCardProps = {
  creation: ProjectCreation
  onCancel: () => void
  onRetry: () => void
}

export default function PendingProjectCard({
  creation,
  onCancel,
  onRetry,
}: PendingProjectCardProps) {
  return (
    <article className="flex min-h-[240px] w-[427px] max-w-full flex-col justify-between gap-5 rounded-[12px] border border-[var(--theme-border,#e4e7eb)] bg-[var(--theme-surface,#fff)] px-5 py-5 text-[var(--theme-text,#16181d)]">
      <div className="min-w-0 space-y-1.5">
        <h2 className="truncate text-[24px] leading-8 font-semibold" title={creation.name}>
          {creation.name}
        </h2>
        {creation.description && (
          <p className="line-clamp-2 text-[14px] text-[var(--theme-muted,#555f6e)]">
            {creation.description}
          </p>
        )}
      </div>
      <div className="rounded-lg bg-[var(--theme-raised,#f1f5f9)] p-3.5">
        {creation.stage === 'failed' ? (
          <p role="alert" className="text-[14px] break-keep text-[var(--theme-danger,#b42318)] [overflow-wrap:anywhere]">
            {creation.error}
          </p>
        ) : creation.stage === 'checking' ? (
          <p role="status" className="text-[14px]">
            프로젝트 생성 권한을 확인하고 있습니다.
          </p>
        ) : (
          <VideoUploadProgress
            confirmedBytes={creation.confirmedBytes}
            totalBytes={creation.totalBytes}
            registering={creation.stage === 'registering'}
            registrationLabel="프로젝트를 등록하는 중입니다."
          />
        )}
        {(creation.stage === 'failed' ||
          creation.stage === 'checking' ||
          creation.stage === 'uploading') && (
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              onClick={creation.stage === 'failed' ? onRetry : onCancel}
              className={`min-h-8 rounded-md px-2 text-[13px] font-semibold transition-colors hover:bg-[var(--theme-surface,#fff)] motion-reduce:transition-none ${creation.stage === 'failed' ? 'text-[var(--theme-link,#1d4ed8)]' : 'text-[var(--theme-muted,#555f6e)] hover:text-[var(--theme-text,#16181d)]'} ${commonStyles.focus}`}
            >
              {creation.stage === 'failed' ? '다시 시도' : '업로드 취소'}
            </button>
          </div>
        )}
      </div>
    </article>
  )
}
