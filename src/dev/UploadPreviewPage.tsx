import { useState } from 'react'
import { commonStyles } from '../components/common/styles'
import PendingProjectCard from '../components/project/PendingProjectCard'
import type { ProjectCreation } from '../services/projectCreation'

const example: ProjectCreation = {
  id: 'upload-preview',
  teamId: 'preview',
  name: '인터뷰 편집본 검토',
  description: '팀원과 함께 자막과 장면 전환을 확인합니다.',
  stage: 'uploading',
  confirmedBytes: 42,
  totalBytes: 100,
}

const buttonClass = `rounded-md border border-[var(--theme-border,#e4e7eb)] px-3 py-1.5 text-sm font-semibold hover:bg-[var(--theme-hover,#f1f5f9)] ${commonStyles.focus}`

function CancelledExample({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex min-h-[240px] w-full max-w-[427px] flex-col items-center justify-center gap-3 rounded-xl border border-[var(--theme-border,#e4e7eb)]">
      <p role="status" className="text-sm text-[var(--theme-muted,#555f6e)]">
        업로드를 취소했습니다.
      </p>
      <button type="button" className={buttonClass} onClick={onReset}>
        예시 다시 시작
      </button>
    </div>
  )
}

export default function UploadPreviewPage() {
  const [percent, setPercent] = useState(42)
  const [cancelled, setCancelled] = useState(false)
  const [finalizingCancelled, setFinalizingCancelled] = useState(false)
  const [retrying, setRetrying] = useState(false)

  return (
    <main className="mx-auto max-w-[1120px] space-y-8 px-[clamp(16px,4vw,40px)] py-8 text-[var(--theme-text,#16181d)]">
      <h1 className="text-[28px] font-semibold tracking-tight">프로젝트 업로드 미리보기</h1>
      <div className="grid gap-x-6 gap-y-8 min-[680px]:grid-cols-2">
        <section className="min-w-0 space-y-3" aria-labelledby="uploading-example">
          <h2 id="uploading-example" className="font-semibold">
            업로드 중
          </h2>
          {cancelled ? (
            <CancelledExample onReset={() => setCancelled(false)} />
          ) : (
            <PendingProjectCard
              creation={{ ...example, confirmedBytes: percent }}
              onCancel={() => setCancelled(true)}
              onRetry={() => undefined}
            />
          )}
          <label className="flex max-w-[427px] items-center gap-3 text-sm">
            <span className="shrink-0">진행률 조정</span>
            <input
              type="range"
              min={0}
              max={100}
              value={percent}
              disabled={cancelled}
              onChange={(event) => setPercent(event.currentTarget.valueAsNumber)}
              className="min-w-0 flex-1 accent-[var(--theme-focus,#2563eb)]"
            />
          </label>
        </section>
        <section className="min-w-0 space-y-3" aria-labelledby="finalizing-example">
          <h2 id="finalizing-example" className="font-semibold">
            영상 전송 완료
          </h2>
          {finalizingCancelled ? (
            <CancelledExample onReset={() => setFinalizingCancelled(false)} />
          ) : (
            <PendingProjectCard
              creation={{ ...example, confirmedBytes: 100 }}
              onCancel={() => setFinalizingCancelled(true)}
              onRetry={() => undefined}
            />
          )}
        </section>
        <section className="min-w-0 space-y-3" aria-labelledby="registering-example">
          <h2 id="registering-example" className="font-semibold">
            프로젝트 등록 중
          </h2>
          <PendingProjectCard
            creation={{ ...example, stage: 'registering', confirmedBytes: 100 }}
            onCancel={() => undefined}
            onRetry={() => undefined}
          />
        </section>
        <section className="min-w-0 space-y-3" aria-labelledby="failed-example">
          <h2 id="failed-example" className="font-semibold">
            업로드 실패와 재시도
          </h2>
          <PendingProjectCard
            creation={{
              ...example,
              confirmedBytes: 58,
              stage: retrying ? 'uploading' : 'failed',
              error: '영상 업로드에 실패했습니다. 연결을 확인하고 다시 시도해 주세요.',
            }}
            onCancel={() => setRetrying(false)}
            onRetry={() => setRetrying(true)}
          />
        </section>
      </div>
    </main>
  )
}
