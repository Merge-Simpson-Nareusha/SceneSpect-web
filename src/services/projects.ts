import { apiFileRequest, apiRequest, resolveApiResourceUrl } from './api'

export { uploadImage as uploadProjectImage } from './media'
export { uploadProjectVideo, type VideoUploadOptions } from './videoUpload'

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

export function createTeamProject(teamId: string, payload: ProjectCreatePayload, signal?: AbortSignal) {
  return apiRequest<{ project: ApiProject }>(
    `/api/v1/teams/${encodeURIComponent(teamId)}/projects`,
    { method: 'POST', body: payload, signal },
  )
}

export function getProject(projectId: string, signal?: AbortSignal) {
  return apiRequest<{ project: ApiProject }>(`/api/v1/projects/${encodeURIComponent(projectId)}`, {
    signal,
    cache: 'no-store',
  })
}

export function canUploadProjectMedia(project: ApiProject | null, projectId?: string) {
  return Boolean(
    projectId &&
    project?.id === projectId &&
    (project.accessLevel === 'EDITOR' || project.accessLevel === 'MANAGER'),
  )
}

export const projectUploadHint = '수정 영상과 썸네일을 올리려면 프로젝트 편집 권한이 필요합니다.'

export async function checkProjectUploadPermission(projectId: string, signal: AbortSignal) {
  const { project } = await getProject(projectId, signal)
  signal.throwIfAborted()
  if (!canUploadProjectMedia(project, projectId)) throw new Error(projectUploadHint)
}

export function deleteProject(projectId: string) {
  return apiRequest<void>(`/api/v1/projects/${encodeURIComponent(projectId)}`, { method: 'DELETE' })
}

export function requestProjectDeletion(projectId: string, message: string) {
  return apiRequest<unknown>(`/api/v1/projects/${encodeURIComponent(projectId)}/delete-requests`, {
    method: 'POST',
    body: { message },
  })
}

export function grantProjectPermission(projectId: string, userId: string, signal?: AbortSignal) {
  return apiRequest<void>(
    `/api/v1/projects/${encodeURIComponent(projectId)}/permissions/${encodeURIComponent(userId)}`,
    { method: 'PUT', body: { accessLevel: 'VIEWER' }, signal },
  )
}

export function updateProject(projectId: string, payload: ProjectUpdatePayload) {
  return apiRequest<{ project: ApiProject }>(`/api/v1/projects/${encodeURIComponent(projectId)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function getProjectVersions(projectId: string, signal?: AbortSignal) {
  return apiRequest<{ versions: ApiProjectVersion[] }>(
    `/api/v1/projects/${encodeURIComponent(projectId)}/versions`,
    { signal, cache: 'no-store' },
  )
}

export function getProjectVersion(projectId: string, versionId: string, signal?: AbortSignal) {
  return apiRequest<{ version: ApiProjectVersion }>(
    `/api/v1/projects/${encodeURIComponent(projectId)}/versions/${encodeURIComponent(versionId)}`,
    { signal, cache: 'no-store' },
  )
}

function getDownloadFileName(contentDisposition: string | null) {
  const encodedName = contentDisposition?.match(/;\s*filename\*=utf-8'[^']*'([^;]+)/i)?.[1]
  if (encodedName) {
    try {
      return decodeURIComponent(encodedName.trim())
    } catch {
      // A malformed extended filename can still have a usable plain filename.
    }
  }

  const plainName = contentDisposition?.match(/;\s*filename\s*=\s*(?:"([^"]*)"|([^;]+))/i)
  return (plainName?.[1] ?? plainName?.[2])?.trim()
}

export async function downloadProjectVersion(version: ApiProjectVersion, signal: AbortSignal) {
  const { blob, contentDisposition } = await apiFileRequest(
    `/api/v1/projects/${encodeURIComponent(version.projectId)}/versions/${encodeURIComponent(version.id)}/download`,
    { headers: { Accept: 'video/mp4' }, signal },
  )
  return { blob, fileName: getDownloadFileName(contentDisposition) || version.fileName }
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

export function resolveProjectMediaUrl(url: string) {
  return resolveApiResourceUrl(url)
}
