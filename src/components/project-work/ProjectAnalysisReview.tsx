import { useState } from 'react'
import { useProjectAnalysis } from '../../hooks/useProjectAnalysis'
import type { ProjectAnalysis } from '../../services/projectAnalysis'
import { commonStyles } from '../common/styles'
import AIReviewCard from './AIReviewCard'

const phaseLabels = {
  loading: '조회 중',
  idle: '미분석',
  submitting: '영상 전송 중',
  queued: '분석 대기',
  running: '분석 중',
  saving: '결과 저장 중',
  done: '분석 완료',
  failed: '분석 실패',
}

const phaseDescriptions = {
  loading: '이 영상의 분석 결과를 확인하고 있습니다.',
  idle: '이 영상의 AI 분석 결과가 아직 없습니다.',
  submitting: '분석 서버로 영상을 전송하고 있습니다.',
  queued: '영상 전송이 끝났습니다. 분석을 기다리고 있습니다.',
  running: 'AI가 영상에서 검토할 구간을 찾고 있습니다.',
  saving: '분석이 완료되었습니다. 결과를 저장하고 있습니다.',
  done: '분석이 완료되었습니다.',
  failed: 'AI 분석을 완료하지 못했습니다.',
}

function AnalysisCandidates({
  analysis,
  onSeek,
}: {
  analysis: ProjectAnalysis
  onSeek: (seconds: number) => void
}) {
  const [visibleCount, setVisibleCount] = useState(5)
  if (analysis.events.length === 0) return null

  return (
    <div className="space-y-2">
      <ul className="space-y-2">
        {analysis.events.slice(0, visibleCount).map((event) => (
          <li key={event.id}>
            <button
              type="button"
              onClick={() => onSeek(event.startMs / 1000)}
              className={`w-full space-y-1 rounded-[7px] border border-[var(--theme-border,#e3e6eb)] px-3 py-2 text-left hover:border-[var(--theme-focus,#2563eb)] ${commonStyles.focus}`}
            >
              <span className="block text-[12px] font-medium text-[var(--theme-link,#2563eb)] tabular-nums">
                {event.startTime.split('.')[0]} – {event.endTime.split('.')[0]}
              </span>
              <span className="block text-[13px] font-medium">
                {event.label === 'unverified_impact' ? '충격음 확인 필요' : '물리적 충돌 의심 구간'}
              </span>
              {event.transcript?.[0]?.text && (
                <span className="block text-[12px] wrap-anywhere text-[var(--theme-muted,#6b7280)]">
                  {event.transcript[0].text}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      {analysis.events.length > visibleCount && (
        <button
          type="button"
          onClick={() => setVisibleCount((count) => count + 5)}
          className={`text-[12px] font-semibold text-[var(--theme-link,#2563eb)] hover:underline ${commonStyles.focus}`}
        >
          후보 더 보기
        </button>
      )}
    </div>
  )
}

export default function ProjectAnalysisReview({
  projectId,
  versionId,
  userId,
  canEdit,
  onSeek,
}: {
  projectId: string
  versionId: string
  userId?: string
  canEdit: boolean
  onSeek: (seconds: number) => void
}) {
  const { state, run } = useProjectAnalysis(projectId, versionId, userId, canEdit)
  const { analysis, phase, retry, error } = state
  const canAct = phase === 'idle' || phase === 'done' || phase === 'failed'
  const content = analysis
    ? { status: 'ready' as const, message: `검토 후보 ${analysis.events.length}건` }
    : { status: 'unavailable' as const, description: phaseDescriptions[phase] }

  return (
    <AIReviewCard
      variant="project"
      analysisStatusLabel={phaseLabels[phase]}
      className="mt-5 w-full"
      {...content}
    >
      {analysis && !canAct && (
        <p role="status" className="text-[13px] text-[var(--theme-muted,#6b7280)]">
          {phaseDescriptions[phase]}
        </p>
      )}
      {error && (
        <p role="alert" className="text-[13px] text-[var(--theme-danger,#e64c50)]">
          {error}
        </p>
      )}
      {analysis && <AnalysisCandidates key={analysis.id} analysis={analysis} onSeek={onSeek} />}
      {canAct && (retry || canEdit) && (
        <button
          type="button"
          onClick={() => void (retry ? run('load') : run('start', analysis?.id))}
          className={`rounded-[8px] border border-[var(--theme-border,#e3e6eb)] px-4 py-2.5 text-[13px] font-semibold text-[var(--theme-link,#2563eb)] hover:border-[var(--theme-focus,#2563eb)] ${commonStyles.focus}`}
        >
          {retry === 'job'
            ? '분석 상태 다시 확인'
            : retry === 'load'
              ? '결과 다시 불러오기'
              : analysis
                ? 'AI 다시 분석'
                : 'AI 분석 시작'}
        </button>
      )}
    </AIReviewCard>
  )
}
