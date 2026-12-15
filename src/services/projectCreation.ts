import { getApiErrorMessage, getApiErrorStatus, getSessionSignal } from './api'
import { getCurrentUser } from './auth'
import { getTeamMembers, type ApiTeamMember } from './teams'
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
  stage: 'checking' | 'uploading' | 'registering' | 'failed' | 'complete'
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

export const creationPermissionHint = '팀장에게 프로젝트 생성 권한(수정허용)을 요청해 주세요.'

export async function getProjectCreationMember(teamId: string, signal: AbortSignal) {
  const [user, { members }] = await Promise.all([getCurrentUser(), getTeamMembers(teamId, signal)])
  signal.throwIfAborted()
  const member = members.find((item) => item.userId === user.id)
  if (!user.id || !member) throw new Error('현재 계정의 팀원 정보를 확인하지 못했습니다.')
  return member
}

export function canCreateProject(member: ApiTeamMember, visibility: ProjectCreateInput['visibility']) {
  if (member.role === 'LEADER' || member.role === 'DEPUTY') return true
  return visibility === 'team' && member.role === 'MEMBER' && member.canCreateProjects === true
}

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
  let stageLabel = '프로젝트 생성 권한 확인'
  let registrationDenied = false
  update(id, { stage: 'checking', error: undefined })

  try {
    // 목록을 연 뒤 권한이 변경될 수 있어 전송과 재시도 직전에 다시 확인합니다.
    const member = await getProjectCreationMember(teamId, signal)
    if (!canCreateProject(member, input.visibility)) {
      throw new Error(
        input.visibility === 'members'
          ? '선택한 멤버 공개는 팀장과 부팀장만 설정할 수 있습니다.'
          : creationPermissionHint,
      )
    }
    stageLabel = '영상 업로드'
    if (!task.video) update(id, { stage: 'uploading' })
    task.video ??= await uploadProjectVideo(input.video, {
      teamId,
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
        registrationDenied = status === 403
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
        error: registrationDenied
          ? '프로젝트 등록 실패. 팀장에게 생성 권한을 확인한 뒤 새로고침 없이 이 카드에서 다시 시도해 주세요.'
          : `${stageLabel} 실패. ${getApiErrorMessage(reason, '다시 시도해 주세요.')}`,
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
    stage: 'checking',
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
  if (entry?.stage !== 'checking' && entry?.stage !== 'uploading') return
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
