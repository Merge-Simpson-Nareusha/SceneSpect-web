import { apiRequest, resolveApiResourceUrl } from './api'

export type ProjectVisibility = 'TEAM' | 'SELECTED'
export type ApiProjectStatus = 'IN_PROGRESS' | 'PAUSED' | 'COMPLETED'

export type ApiProjectVersion = {
  id: string
  projectId: string
  versionNumber: number
  fileName: string
  videoUrl: string
  isCurrent: boolean
  analysisStatus: string
  createdBy: string
  createdAt: string
}

export type ApiChecklistItem = { id: string; label: string; checked: boolean }

export type ApiProject = {
  id: string
  teamId: string
  name: string
  description: string
  thumbnailUrl?: string | null
  videoUrl: string
  videoFileName?: string
  visibility: ProjectVisibility
  status: ApiProjectStatus
  createdBy?: string
  accessLevel?: 'VIEWER' | 'EDITOR' | 'MANAGER'
  createdAt: string
  updatedAt: string
}

export type ProjectCreatePayload = Pick<
  ApiProject,
  'name' | 'description' | 'videoUrl' | 'visibility'
> & { thumbnailUrl?: string; videoFileName?: string }

export type ProjectUpdatePayload = {
  name: string
  description: string
  thumbnailUrl?: string
  visibility?: ProjectVisibility
  status?: ApiProjectStatus
}

export function getTeamProjects(teamId: string, signal?: AbortSignal) {
  return apiRequest<{ projects: ApiProject[] }>(
    `/api/v1/teams/${encodeURIComponent(teamId)}/projects`,
    { signal },
  )
}

export function createTeamProject(teamId: string, payload: ProjectCreatePayload) {
  return apiRequest<{ project: ApiProject }>(
    `/api/v1/teams/${encodeURIComponent(teamId)}/projects`,
    { method: 'POST', body: payload },
  )
}

export function getProject(projectId: string) {
  return apiRequest<{ project: ApiProject }>(`/api/v1/projects/${encodeURIComponent(projectId)}`)
}

export function grantProjectPermission(projectId: string, userId: string) {
  return apiRequest<void>(
    `/api/v1/projects/${encodeURIComponent(projectId)}/permissions/${encodeURIComponent(userId)}`,
    { method: 'PUT', body: { accessLevel: 'VIEWER' } },
  )
}

export function updateProject(projectId: string, payload: ProjectUpdatePayload) {
  return apiRequest<{ project: ApiProject }>(`/api/v1/projects/${encodeURIComponent(projectId)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function getProjectVersions(projectId: string) {
  return apiRequest<{ versions: ApiProjectVersion[] }>(
    `/api/v1/projects/${encodeURIComponent(projectId)}/versions`,
  )
}

export function getProjectVersion(projectId: string, versionId: string) {
  return apiRequest<{ version: ApiProjectVersion }>(
    `/api/v1/projects/${encodeURIComponent(projectId)}/versions/${encodeURIComponent(versionId)}`,
  )
}

export function setCurrentProjectVersion(projectId: string, versionId: string) {
  return apiRequest<void>(`/api/v1/projects/${encodeURIComponent(projectId)}/versions/current`, {
    method: 'PUT',
    body: { versionId },
  })
}

export function createProjectVersion(
  projectId: string,
  payload: { videoUrl: string; fileName: string },
) {
  return apiRequest<{ version: ApiProjectVersion }>(
    `/api/v1/projects/${encodeURIComponent(projectId)}/versions`,
    { method: 'POST', body: payload },
  )
}

export function getVersionChecklist(projectId: string, versionId: string) {
  return apiRequest<{ items: ApiChecklistItem[] }>(
    `/api/v1/projects/${encodeURIComponent(projectId)}/versions/${encodeURIComponent(versionId)}/checklist`,
  )
}

export function saveVersionChecklist(
  projectId: string,
  versionId: string,
  items: ApiChecklistItem[],
) {
  return apiRequest<{ items: ApiChecklistItem[] }>(
    `/api/v1/projects/${encodeURIComponent(projectId)}/versions/${encodeURIComponent(versionId)}/checklist`,
    { method: 'PUT', body: { items } },
  )
}

export function uploadProjectVideo(file: File) {
  const body = new FormData()
  body.append('file', file)
  return apiRequest<{ url: string; fileName: string; sizeBytes?: number; contentType?: string }>(
    '/api/v1/media/videos',
    {
      method: 'POST',
      body,
    },
  )
}

export function uploadProjectImage(file: File) {
  const body = new FormData()
  body.append('file', file)
  return apiRequest<{ url: string }>('/api/v1/media/images', { method: 'POST', body })
}

export function resolveProjectMediaUrl(url: string) {
  return resolveApiResourceUrl(url)
}
