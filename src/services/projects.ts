import { apiRequest } from './api'

export type ProjectVisibility = 'TEAM' | 'SELECTED'

export type ApiProject = {
  id: string
  teamId: string
  name: string
  description: string
  thumbnailUrl?: string | null
  videoUrl: string
  videoFileName?: string
  visibility: ProjectVisibility
  createdBy?: string
  accessLevel?: string
  createdAt: string
  updatedAt: string
}

export type ProjectCreatePayload = {
  name: string
  description: string
  thumbnailUrl?: string
  videoUrl: string
  videoFileName: string
  visibility: ProjectVisibility
}

export type ProjectUpdatePayload = {
  name: string
  description: string
  thumbnailUrl?: string
  visibility: ProjectVisibility
}

export function getTeamProjects(teamId: string) {
  return apiRequest<{ projects: ApiProject[] }>(
    `/api/v1/teams/${encodeURIComponent(teamId)}/projects`,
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

export function updateProject(projectId: string, payload: ProjectUpdatePayload) {
  return apiRequest<{ project: ApiProject }>(`/api/v1/projects/${encodeURIComponent(projectId)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function uploadProjectVideo(file: File) {
  const body = new FormData()
  body.append('file', file)
  return apiRequest<{ url: string; fileName: string; sizeBytes: number; contentType: string }>(
    '/api/v1/media/videos',
    { method: 'POST', body },
  )
}

export function uploadProjectImage(file: File) {
  const body = new FormData()
  body.append('file', file)
  return apiRequest<{ url: string }>('/api/v1/media/images', { method: 'POST', body })
}
