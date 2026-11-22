import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import NavigationHeader from '../components/layout/NavigationHeader'
import ProjectCreateDialog, {
  type ProjectCreateInput,
} from '../components/project/ProjectCreateDialog'
import { ProjectCard } from '../components/project'
import ProjectStatusFilter from '../components/project/ProjectStatusFilter'
import { projectStatuses } from '../components/project/projectStatuses'
import type { ProjectStatus } from '../components/project'
import TeamCreateButton from '../components/team/TeamCreateButton'
import TeamSortButton from '../components/team/TeamSortButton'
import type { TeamSort } from '../components/team/types'
import { getCachedUser, logout } from '../services/auth'
import { getTeam } from '../services/teams'
import { ApiError, getApiErrorMessage } from '../services/api'
import { addLocalProject, getLocalProjects, type ProjectListItem } from '../services/localProjects'
import { getTeamProjects, toProjectListItem } from '../services/projects'
import styles from './ProjectListPage.module.css'

export type { ProjectListItem } from '../services/localProjects'

const gridClassName =
  'grid grid-cols-1 justify-items-center gap-x-[30px] gap-y-[40px] min-[1010px]:grid-cols-2 min-[1490px]:grid-cols-3'

type ProjectListViewProps = {
  teamName: string
  projects: ProjectListItem[]
  onOpenProject: (id: string) => void
  onCreateProject?: (input: ProjectCreateInput) => void
  showEmpty?: boolean
}

export function ProjectListView({
  teamName,
  projects,
  onOpenProject,
  onCreateProject,
  showEmpty = true,
}: ProjectListViewProps) {
  const [sort, setSort] = useState<TeamSort>('recent')
  const [statuses, setStatuses] = useState<ProjectStatus[]>(projectStatuses)
  const [previousView, setPreviousView] = useState<{
    sort: TeamSort
    statuses: ProjectStatus[]
  } | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const sortTimer = useRef<number | undefined>(undefined)
  const visibleProjects = (order: TeamSort, selectedStatuses: ProjectStatus[]) =>
    projects
      .filter((project) => project.status ? selectedStatuses.includes(project.status) : selectedStatuses.length === projectStatuses.length)
      .sort((left, right) => {
        if (order === 'recent') return 0
        if (order === 'name') return left.name.localeCompare(right.name, 'ko')
        if (order === 'created') return Date.parse(right.createdAt) - Date.parse(left.createdAt)
        return Date.parse(right.updatedAt) - Date.parse(left.updatedAt)
      })
  const currentProjects = visibleProjects(sort, statuses)

  useEffect(() => () => window.clearTimeout(sortTimer.current), [])

  const changeView = (nextSort: TeamSort, nextStatuses: ProjectStatus[]) => {
    if (nextSort === sort && nextStatuses === statuses) return
    window.clearTimeout(sortTimer.current)
    if (projects.length > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPreviousView({ sort, statuses })
      sortTimer.current = window.setTimeout(() => setPreviousView(null), 280)
    } else {
      setPreviousView(null)
    }
    setSort(nextSort)
    setStatuses(nextStatuses)
  }

  return (
    <>
      <main className="mx-auto min-h-[calc(100svh-80px)] w-full max-w-[1512px] px-5 pb-16 text-[#16181d] lg:px-[70px]">
        <header className="flex flex-wrap items-center justify-between gap-4 py-4 sm:py-6">
          <h1 className="text-[28px] font-semibold tracking-[-0.04em] sm:text-[32px]">
            {teamName}
          </h1>
          <div className="flex flex-wrap items-center justify-end gap-3 sm:gap-4">
            {projects.some(({ status }) => status) && <ProjectStatusFilter value={statuses} onChange={(next) => changeView(sort, next)} />}
            <TeamSortButton
              value={sort}
              onChange={(next) => changeView(next, statuses)}
              label="프로젝트"
              showSelectedLabel
              showModified
            />
            <TeamCreateButton onClick={() => setCreateOpen(true)}>새 프로젝트</TeamCreateButton>
          </div>
        </header>

        {projects.length > 0 ? (
          <div className="grid">
            {previousView && (
              <div inert className={`${gridClassName} ${styles.fadeOut} col-start-1 row-start-1`}>
                {visibleProjects(previousView.sort, previousView.statuses).map((project) => (
                  <ProjectCard
                    key={project.id}
                    {...project}
                    onOpen={() => onOpenProject(project.id)}
                  />
                ))}
              </div>
            )}
            <div
              className={`${gridClassName} ${previousView ? styles.fadeIn : ''} col-start-1 row-start-1`}
            >
              {currentProjects.map((project) => (
                <ProjectCard
                  key={project.id}
                  {...project}
                  onOpen={() => onOpenProject(project.id)}
                />
              ))}
              {currentProjects.length === 0 && (
                <div className="col-span-full w-full rounded-[12px] border border-[#e4e7eb] px-5 py-16 text-center">
                  <p className="text-[18px] font-semibold">선택한 상태의 프로젝트가 없습니다.</p>
                  <button
                    type="button"
                    onClick={() => changeView(sort, projectStatuses)}
                    className="mt-3 cursor-pointer text-[15px] font-medium text-[#2563eb] underline underline-offset-2"
                  >
                    전체 보기
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : showEmpty && (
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
          onCreate={
            onCreateProject
              ? (input) => {
                  onCreateProject(input)
                  if (!statuses.includes('inProgress')) {
                    setStatuses(
                      projectStatuses.filter(
                        (status) => status === 'inProgress' || statuses.includes(status),
                      ),
                    )
                  }
                }
              : undefined
          }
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
  const userId = user?.id ?? 'guest'
  const [projects, setProjects] = useState(() => getLocalProjects(userId, teamId ?? ''))
  const [serverProjects, setServerProjects] = useState<ProjectListItem[]>([])
  const [projectError, setProjectError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [loadedAttempt, setLoadedAttempt] = useState(-1)

  const createProject = ({ name, description, video, thumbnail }: ProjectCreateInput) => {
    const now = new Date().toISOString()
    const nextProjects = addLocalProject(userId, teamId ?? '', {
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
    })
    setProjects(nextProjects)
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

  useEffect(() => {
    if (!teamId) return
    const controller = new AbortController()
    getTeamProjects(teamId, controller.signal).then(
      ({ projects }) => {
        if (controller.signal.aborted) return
        setServerProjects(projects.map(toProjectListItem))
        setProjectError('')
        setLoadedAttempt(attempt)
      },
      (reason: unknown) => {
        if (controller.signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401) {
          navigate('/login', { replace: true })
          return
        }
        setProjectError(getApiErrorMessage(reason, '프로젝트 목록을 불러오지 못했습니다.'))
        setLoadedAttempt(attempt)
      },
    )
    return () => controller.abort()
  }, [attempt, navigate, teamId])

  const handleLogout = async () => {
    try {
      await logout()
    } catch {
      /* 로컬 로그아웃은 계속 진행합니다. */
    }
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-svh bg-white">
      <NavigationHeader
        sticky
        auth="signedIn"
        userName={user?.nickname ?? ''}
        email={user?.email ?? ''}
        profileHref="/mypage"
        settingsHref="/settings"
        onLogout={handleLogout}
        homeHref="/teams"
        links={[
          { label: '내 팀', href: '/teams' },
          { label: '프로젝트 소개', href: '#projects' },
          { label: '팀 소개', href: '#team' },
        ]}
      />
      {error && (
        <p role="alert" className="mx-auto max-w-[1372px] px-5 py-8 text-[#b42318]">
          {error}
        </p>
      )}
      {teamId && loadedAttempt !== attempt ? (
        <p role="status" className="px-5 py-8 text-center">프로젝트를 불러오는 중입니다.</p>
      ) : projectError && (
        <p role="alert" className="px-5 py-8 text-center text-[#b42318]">
          {projectError}{' '}
          <button type="button" className="text-[#2864e9] underline" onClick={() => setAttempt(attempt + 1)}>다시 시도</button>
        </p>
      )}
      <ProjectListView
        teamName={teamName}
        projects={[...projects, ...serverProjects]}
        showEmpty={!teamId || (loadedAttempt === attempt && !projectError)}
        onCreateProject={createProject}
        onOpenProject={(id) => {
          const project = projects.find((item) => item.id === id)
          if (!project) {
            navigate(`/projects/${encodeURIComponent(id)}/work`)
          } else {
            navigate('/projects/work', {
              state: {
                draftVideo: { name: project.videoName, url: project.videoUrl, shared: true },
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
