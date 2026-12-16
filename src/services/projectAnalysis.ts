import { apiRequest } from './api'

export type AnalysisEvent = {
  id: string
  label: 'physical_violence_candidate' | 'unverified_impact'
  startMs: number
  startTime: string
  endTime: string
  transcript: { text: string }[]
}

export type ProjectAnalysis = {
  id: string
  events: AnalysisEvent[]
}

type AnalysisJob = {
  analysisId: string
  status: 'queued' | 'running' | 'succeeded' | 'failed'
  errorCode?: string
}

const versionPath = (projectId: string, versionId: string) =>
  `/api/v1/projects/${encodeURIComponent(projectId)}/versions/${encodeURIComponent(versionId)}`

const jobPath = (projectId: string, versionId: string, jobId: string) =>
  `${versionPath(projectId, versionId)}/analysis-jobs/${encodeURIComponent(jobId)}`

const analysisStartTimeoutMs =
  Number(import.meta.env.VITE_FUSION_UPLOAD_TIMEOUT_SECONDS ?? 7200) * 1000

const requestSignal = (signal: AbortSignal, timeout = 35_000) =>
  AbortSignal.any([signal, AbortSignal.timeout(timeout)])

export function getProjectAnalysis(projectId: string, versionId: string, signal: AbortSignal) {
  return apiRequest<{ analysis: ProjectAnalysis }>(
    `${versionPath(projectId, versionId)}/analysis`,
    {
      cache: 'no-store',
      signal: requestSignal(signal),
    },
  )
}

export function startProjectAnalysis(projectId: string, versionId: string, signal: AbortSignal) {
  return apiRequest<{ job: AnalysisJob }>(`${versionPath(projectId, versionId)}/analysis-jobs`, {
    method: 'POST',
    signal: requestSignal(signal, analysisStartTimeoutMs),
  })
}

export function getProjectAnalysisJob(
  projectId: string,
  versionId: string,
  jobId: string,
  signal: AbortSignal,
) {
  return apiRequest<{ job: AnalysisJob }>(jobPath(projectId, versionId, jobId), {
    cache: 'no-store',
    signal: requestSignal(signal),
  })
}

export function getProjectAnalysisJobResult(
  projectId: string,
  versionId: string,
  jobId: string,
  signal: AbortSignal,
) {
  return apiRequest<{ analysis: unknown }>(`${jobPath(projectId, versionId, jobId)}/result`, {
    cache: 'no-store',
    signal: requestSignal(signal),
  })
}

export function saveProjectAnalysis(
  projectId: string,
  versionId: string,
  analysis: unknown,
  signal: AbortSignal,
) {
  return apiRequest<{ analysis: ProjectAnalysis }>(
    `${versionPath(projectId, versionId)}/analysis`,
    {
      method: 'PUT',
      body: { analysis },
      signal: requestSignal(signal),
    },
  )
}
