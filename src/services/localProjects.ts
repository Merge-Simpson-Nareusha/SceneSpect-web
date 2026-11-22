import type { ProjectCardProps } from '../components/project'

export type ProjectListItem = Pick<
  ProjectCardProps,
  'name' | 'description' | 'status' | 'updatedLabel' | 'coverSrc'
> & { id: string; createdAt: string; updatedAt: string }

type LocalProject = ProjectListItem & { videoName: string; videoUrl: string }
const projectsByTeam = new Map<string, LocalProject[]>()

export function getLocalProjects(userId: string, teamId: string) {
  return projectsByTeam.get(JSON.stringify([userId, teamId])) ?? []
}

export function addLocalProject(userId: string, teamId: string, project: LocalProject) {
  const projects = [project, ...getLocalProjects(userId, teamId)]
  projectsByTeam.set(JSON.stringify([userId, teamId]), projects)
  return projects
}
