import { getApiErrorMessage, getApiErrorStatus, getSessionSignal } from './api'
import {
  createTeamProject,
  getTeamProjects,
  grantProjectPermission,
  resolveProjectMediaUrl,
  uploadProjectImage,
  uploadProjectVideo,
  type ApiProject,
} from './projects'

export type ProjectCreateInput = {
  name: string
  description: string
  video: File
  thumbnail: File | null
  visibility: 'team' | 'members'
  selectedMemberIds: string[]
}

export type ProjectCreation = {
  id: string
  teamId: string
  name: string
  description: string
  totalBytes: number
  confirmedBytes: number
  stage: 'uploading' | 'registering' | 'failed' | 'complete'
  error?: string
  project?: ApiProject
  failedMemberIds?: string[]
}

type CreationTask = {
  id: string
  teamId: string
  input?: ProjectCreateInput
  session: AbortSignal
  onSessionEnd: () => void
  controller?: AbortController
  resume: { uploadId?: string }
  video?: Awaited<ReturnType<typeof uploadProjectVideo>>
  thumbnail?: Awaited<ReturnType<typeof uploadProjectImage>>
  registrationUncertain?: boolean
  projectId?: string
}

let creations: ProjectCreation[] = []
let nextCreationId = 0
const tasks = new Map<string, CreationTask>()
const listeners = new Set<() => void>()

export function subscribeProjectCreations(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const getProjectCreations = () => creations

function publish(next: ProjectCreation[]) {
  creations = next
  listeners.forEach((listener) => listener())
}

function update(id: string, change: Partial<ProjectCreation>) {
  publish(creations.map((entry) => (entry.id === id ? { ...entry, ...change } : entry)))
}

function remove(id: string) {
  const task = tasks.get(id)
  if (task) {
    task.session.removeEventListener('abort', task.onSessionEnd)
    tasks.delete(id)
  }
  publish(creations.filter((entry) => entry.id !== id))
}

async function run(task: CreationTask, entry: ProjectCreation) {
  const input = task.input
  if (!input || task.controller || task.session.aborted) return

  const controller = new AbortController()
  task.controller = controller
  const signal = AbortSignal.any([controller.signal, task.session])
  const { id, teamId } = task
  let stageLabel = '영상 업로드'
  update(id, {
    stage: task.video ? 'registering' : 'uploading',
    error: undefined,
  })

  try {
    task.video ??= await uploadProjectVideo(input.video, {
      signal,
      resume: task.resume,
      onProgress: (confirmedBytes) => {
        if (!signal.aborted) update(id, { confirmedBytes })
      },
    })
    signal.throwIfAborted()
    update(id, { stage: 'registering', confirmedBytes: entry.totalBytes })

    stageLabel = '썸네일 업로드'
    if (input.thumbnail) task.thumbnail ??= await uploadProjectImage(input.thumbnail, signal)

    stageLabel = '프로젝트 등록'
    // If the first response was lost, look for its uniquely uploaded video before creating again.
    let project: ApiProject | undefined
    if (task.registrationUncertain) {
      const { projects } = await getTeamProjects(teamId, signal)
      const uploadedUrl = resolveProjectMediaUrl(task.video.url)
      project = projects.find((item) => resolveProjectMediaUrl(item.videoUrl) === uploadedUrl)
    }
    if (!project) {
      task.registrationUncertain = true
      try {
        const result = await createTeamProject(
          teamId,
          {
            name: input.name,
            description: input.description,
            videoUrl: task.video.url,
            videoFileName: task.video.fileName || input.video.name,
            thumbnailUrl: task.thumbnail ? resolveProjectMediaUrl(task.thumbnail.url) : undefined,
            visibility: input.visibility === 'members' ? 'SELECTED' : 'TEAM',
          },
          signal,
        )
        project = result.project
      } catch (error) {
        const status = getApiErrorStatus(error)
        task.registrationUncertain =
          status === undefined || status === 0 || status === 408 || status >= 500
        throw error
      }
    }

    task.projectId = project.id
    const failedMemberIds =
      input.visibility === 'members'
        ? await grantMembers(project.id, input.selectedMemberIds, signal)
        : []
    signal.throwIfAborted()
    task.input = undefined
    task.video = undefined
    task.thumbnail = undefined
    update(id, { stage: 'complete', project, failedMemberIds })
  } catch (reason) {
    if (signal.aborted) remove(id)
    else
      update(id, {
        stage: 'failed',
        error: `${stageLabel} 실패. ${getApiErrorMessage(reason, '다시 시도해 주세요.')}`,
      })
  } finally {
    task.controller = undefined
  }
}

async function grantMembers(projectId: string, memberIds: string[], signal: AbortSignal) {
  const results = await Promise.allSettled(
    memberIds.map((id) => grantProjectPermission(projectId, id, signal)),
  )
  return memberIds.filter((_, index) => results[index].status === 'rejected')
}

export function startProjectCreation(teamId: string, input: ProjectCreateInput) {
  const id = String(nextCreationId++)
  const session = getSessionSignal()
  const entry: ProjectCreation = {
    id,
    teamId,
    name: input.name,
    description: input.description,
    totalBytes: input.video.size,
    confirmedBytes: 0,
    stage: 'uploading',
  }
  const onSessionEnd = () => remove(id)
  const task: CreationTask = { id, teamId, input, session, onSessionEnd, resume: {} }
  tasks.set(id, task)
  session.addEventListener('abort', onSessionEnd, { once: true })
  publish([entry, ...creations])
  void run(task, entry)
}

export function retryProjectCreation(id: string) {
  const task = tasks.get(id)
  const entry = creations.find((item) => item.id === id)
  if (task && entry?.stage === 'failed') void run(task, entry)
}

export function cancelProjectCreation(id: string) {
  const entry = creations.find((item) => item.id === id)
  if (entry?.stage !== 'uploading') return
  tasks.get(id)?.controller?.abort()
  remove(id)
}

export function forgetCompletedProjectCreation(id: string) {
  const entry = creations.find((item) => item.id === id)
  if (entry?.stage === 'complete' && !entry.failedMemberIds?.length) remove(id)
}

export function forgetDeletedProjectCreation(teamId: string, projectId: string) {
  for (const task of tasks.values()) {
    if (task.teamId === teamId && task.projectId === projectId) {
      task.controller?.abort()
      remove(task.id)
    }
  }
}

export async function retryProjectCreationPermissions(id: string) {
  const task = tasks.get(id)
  const entry = creations.find((item) => item.id === id)
  if (!task || !entry?.project || !entry.failedMemberIds?.length || task.controller) return
  const controller = new AbortController()
  task.controller = controller
  const signal = AbortSignal.any([controller.signal, task.session])
  try {
    const failedMemberIds = await grantMembers(entry.project.id, entry.failedMemberIds, signal)
    if (!signal.aborted) update(id, { failedMemberIds })
  } finally {
    task.controller = undefined
  }
}
