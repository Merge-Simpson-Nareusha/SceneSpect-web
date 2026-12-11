import type { ProjectStatus } from '../components/project/projectStatuses'

export type LocalProject = {
  id: string
  name: string
  description: string
  status: ProjectStatus
  updatedLabel: string
  coverSrc?: string
  createdAt: string
  updatedAt: string
  videoName: string
  videoUrl: string
}

const projectsByTeam = new Map<string, LocalProject[]>()

export const getLocalProjects = (teamKey: string) => projectsByTeam.get(teamKey) ?? []

export const addLocalProject = (teamKey: string, project: LocalProject) => {
  const projects = [project, ...getLocalProjects(teamKey)]
  projectsByTeam.set(teamKey, projects)
  return projects
}

export const setLocalProject = (teamKey: string, project: LocalProject) => {
  projectsByTeam.set(teamKey, [
    project,
    ...getLocalProjects(teamKey).filter((item) => item.id !== project.id),
  ])
}

export const removeLocalProject = (teamKey: string, projectId: string) => {
  const projects = projectsByTeam.get(teamKey)
  if (projects) projectsByTeam.set(teamKey, projects.filter(({ id }) => id !== projectId))
}

export const getLocalProject = (teamKey: string, projectId: string) =>
  getLocalProjects(teamKey).find((project) => project.id === projectId)

export const updateLocalProject = (
  teamKey: string,
  projectId: string,
  changes: Partial<
    Pick<LocalProject, 'name' | 'description' | 'status' | 'coverSrc' | 'videoName' | 'videoUrl'>
  >,
) => {
  const project = getLocalProject(teamKey, projectId)
  if (!project) return undefined
  if (project.coverSrc?.startsWith('blob:') && project.coverSrc !== changes.coverSrc) {
    URL.revokeObjectURL(project.coverSrc)
  }
  const updated = {
    ...project,
    ...changes,
    updatedAt: new Date().toISOString(),
    updatedLabel: '방금 수정됨',
  }
  projectsByTeam.set(
    teamKey,
    getLocalProjects(teamKey).map((item) => (item.id === projectId ? updated : item)),
  )
  return updated
}
