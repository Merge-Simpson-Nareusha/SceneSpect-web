import { apiRequest, resolveApiMediaUrl } from './api'
import type { ProjectListItem } from './localProjects'

type ApiProject = {
  id: string
  teamId: string
  name: string
  description?: string | null
  thumbnailUrl?: string | null
  videoUrl?: string | null
  createdAt: string
  updatedAt: string
}

const dateFormat = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium' })

export function toProjectListItem(project: ApiProject): ProjectListItem {
  const updatedAt = new Date(project.updatedAt)
  return {
    id: project.id,
    name: project.name,
    description: project.description ?? '',
    coverSrc: resolveApiMediaUrl(project.thumbnailUrl),
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    updatedLabel: Number.isFinite(updatedAt.getTime()) ? dateFormat.format(updatedAt) : '',
  }
}

export function getTeamProjects(teamId: string, signal?: AbortSignal) {
  return apiRequest<{ projects: ApiProject[] }>(
    `/api/v1/teams/${encodeURIComponent(teamId)}/projects`,
    { signal },
  )
}

export function getProject(projectId: string, signal?: AbortSignal) {
  return apiRequest<{ project: ApiProject }>(`/api/v1/projects/${encodeURIComponent(projectId)}`, {
    signal,
  })
}
