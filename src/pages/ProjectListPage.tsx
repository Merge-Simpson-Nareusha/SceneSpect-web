import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import NavigationHeader from '../components/layout/NavigationHeader'
import ProjectCreateDialog, {
  type ProjectCreateInput,
} from '../components/project/ProjectCreateDialog'
import { ProjectCard, type ProjectCardProps } from '../components/project'
import TeamCreateButton from '../components/team/TeamCreateButton'
import TeamSortButton from '../components/team/TeamSortButton'
import type { TeamSort } from '../components/team/types'
import { getCachedUser, logout } from '../services/auth'
import { getTeam } from '../services/teams'
import { ApiError, getApiErrorMessage } from '../services/api'
import { addLocalProject, getLocalProjects, type LocalProject } from '../services/localProjects'
import styles from './ProjectListPage.module.css'

export type ProjectListItem = Pick<
  ProjectCardProps,
  'name' | 'description' | 'updatedLabel' | 'coverSrc'
> & { id: string } & { createdAt: string; updatedAt: string }

const gridClassName =
  'grid grid-cols-1 justify-items-center gap-x-[30px] gap-y-[40px] min-[1010px]:grid-cols-2 min-[1490px]:grid-cols-3'

type ProjectListViewProps = {
  teamName: string
  projects: ProjectListItem[]
  onOpenProject: (id: string) => void
  onCreateProject?: (input: ProjectCreateInput) => void
}

export function ProjectListView({
  teamName,
  projects,
  onOpenProject,
  onCreateProject,
}: ProjectListViewProps) {
  const [sort, setSort] = useState<TeamSort>('recent')
  const [previousSort, setPreviousSort] = useState<TeamSort | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const sortTimer = useRef<number | undefined>(undefined)
  const sortedProjects = (order: TeamSort) =>
    order === 'recent'
      ? projects
      : [...projects].sort((left, right) => {
          if (order === 'name') return left.name.localeCompare(right.name, 'ko')
          if (order === 'created') return Date.parse(right.createdAt) - Date.parse(left.createdAt)
          return Date.parse(right.updatedAt) - Date.parse(left.updatedAt)
        })
  const currentProjects = sortedProjects(sort)

  useEffect(() => () => window.clearTimeout(sortTimer.current), [])

  const changeSort = (nextSort: TeamSort) => {
    if (nextSort === sort) return
    window.clearTimeout(sortTimer.current)
    if (projects.length > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPreviousSort(sort)
      sortTimer.current = window.setTimeout(() => setPreviousSort(null), 280)
    } else {
      setPreviousSort(null)
    }
    setSort(nextSort)
  }

  return (
    <>
      <main className="mx-auto min-h-[calc(100svh-80px)] w-full max-w-[1512px] px-5 pb-16 text-[#16181d] lg:px-[70px]">
        <header className="flex flex-wrap items-center justify-between gap-4 py-4 sm:py-6">
          <h1 className="text-[28px] font-semibold tracking-[-0.04em] sm:text-[32px]">
            {teamName}
          </h1>
          <div className="flex flex-wrap items-center justify-end gap-3 sm:gap-4">
            <TeamSortButton
              value={sort}
              onChange={changeSort}
              label="프로젝트"
              showSelectedLabel
              showModified
            />
            <TeamCreateButton onClick={() => setCreateOpen(true)}>새 프로젝트</TeamCreateButton>
          </div>
        </header>

        {projects.length > 0 ? (
          <div className="grid">
            {previousSort && (
              <div inert className={`${gridClassName} ${styles.fadeOut} col-start-1 row-start-1`}>
                {sortedProjects(previousSort).map((project) => (
                  <ProjectCard
                    key={project.id}
                    {...project}
                    onOpen={() => onOpenProject(project.id)}
                  />
                ))}
              </div>
            )}
            <div
              className={`${gridClassName} ${previousSort ? styles.fadeIn : ''} col-start-1 row-start-1`}
            >
              {currentProjects.map((project) => (
                <ProjectCard
                  key={project.id}
                  {...project}
                  onOpen={() => onOpenProject(project.id)}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-[12px] border border-[#e4e7eb] px-5 py-16 text-center">
            <h2 className="text-[20px] font-semibold">아직 프로젝트가 없습니다.</h2>
            <p className="mt-2 text-[15px] text-[#6b7280]">
              새 프로젝트를 만들면 이곳에서 확인할 수 있습니다.
            </p>
          </div>
        )}
      </main>
      {createOpen && (
        <ProjectCreateDialog
          open
          teamName={teamName}
          onClose={() => setCreateOpen(false)}
          onCreate={onCreateProject}
        />
      )}
    </>
  )
}

function ProjectListPageContent({ teamId }: { teamId?: string }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [teamName, setTeamName] = useState(
    () => (location.state as { teamName?: string } | null)?.teamName ?? '프로젝트 목록',
  )
  const [error, setError] = useState('')
  const user = getCachedUser()
  const draftKey = `${user?.id ?? 'guest'}:${teamId ?? ''}`
  const [projects, setProjects] = useState<LocalProject[]>(() => getLocalProjects(draftKey))

  const createProject = ({ name, description, video, thumbnail }: ProjectCreateInput) => {
    const now = new Date().toISOString()
    const project: LocalProject = {
      id: crypto.randomUUID(),
      name,
      description,
      videoName: video.name,
      videoUrl: URL.createObjectURL(video),
      status: 'inProgress',
      updatedLabel: '방금 수정됨',
      createdAt: now,
      updatedAt: now,
      coverSrc: thumbnail ? URL.createObjectURL(thumbnail) : undefined,
    }
    setProjects(addLocalProject(draftKey, project))
  }

  useEffect(() => {
    if (!teamId) return
    let active = true
    getTeam(teamId).then(
      ({ team }) => {
        if (active) setTeamName(team.name)
      },
      (reason: unknown) => {
        if (!active) return
        if (reason instanceof ApiError && reason.status === 401) {
          navigate('/login', { replace: true })
          return
        }
        setError(getApiErrorMessage(reason, '팀 정보를 불러오지 못했습니다.'))
      },
    )
    return () => {
      active = false
    }
  }, [navigate, teamId])

  const handleLogout = async () => {
    try {
      await logout()
    } catch {
      /* 로컬 로그아웃은 계속 진행합니다. */
    }
    navigate('/', { replace: true })
  }

  return (
    <div className="min-h-svh bg-white">
      <NavigationHeader
        sticky
        auth="signedIn"
        userName={user?.nickname ?? ''}
        email={user?.email ?? ''}
        profileHref="#profile"
        settingsHref="#settings"
        onLogout={handleLogout}
        homeHref="/teams"
        links={[
          { label: '내 팀', href: '/teams' },
          { label: '프로젝트 소개', href: '#projects' },
          { label: '팀 소개', href: '/about/team' },
        ]}
      />
      {error && (
        <p role="alert" className="mx-auto max-w-[1372px] px-5 py-8 text-[#b42318]">
          {error}
        </p>
      )}
      <ProjectListView
        teamName={teamName}
        projects={projects}
        onCreateProject={createProject}
        onOpenProject={(id) => {
          const project = projects.find((item) => item.id === id)
          if (project) {
            navigate('/projects/work', {
              state: {
                draftVideo: { name: project.videoName, url: project.videoUrl, shared: true },
                projectId: project.id,
                teamKey: draftKey,
                teamName,
                listPath: teamId ? `/teams/${teamId}/projects` : '/teams',
              },
            })
          }
        }}
      />
    </div>
  )
}

export default function ProjectListPage() {
  const { teamId } = useParams()
  return <ProjectListPageContent key={teamId} teamId={teamId} />
}
