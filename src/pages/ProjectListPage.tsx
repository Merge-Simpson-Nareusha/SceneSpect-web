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
import { commonStyles } from '../components/common/styles'
import { getCachedUser, logout } from '../services/auth'
import { getTeam } from '../services/teams'
import { ApiError, getApiErrorMessage, resolveApiResourceUrl } from '../services/api'
import {
  createTeamProject,
  getTeamProjects,
  uploadProjectImage,
  uploadProjectVideo,
  type ApiProject,
} from '../services/projects'
import styles from './ProjectListPage.module.css'

export type ProjectListItem = Pick<
  ProjectCardProps,
  'name' | 'description' | 'updatedLabel' | 'coverSrc'
> & {
  id: string
  createdAt: string
  updatedAt: string
  videoUrl?: string
  videoFileName?: string
  visibility?: ApiProject['visibility']
}

const gridClassName =
  'grid grid-cols-1 justify-items-center gap-x-[30px] gap-y-[40px] min-[1010px]:grid-cols-2 min-[1490px]:grid-cols-3'

type ProjectListViewProps = {
  teamName: string
  projects: ProjectListItem[]
  onOpenProject: (id: string) => void
  onCreateProject?: (input: ProjectCreateInput) => void | Promise<void>
  loading?: boolean
  error?: string
  onRetry?: () => void
}

export function ProjectListView({
  teamName,
  projects,
  onOpenProject,
  onCreateProject,
  loading = false,
  error,
  onRetry,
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

        {error && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[14px] text-[#b42318]">
            <p role="alert">{error}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className={`rounded-[6px] border border-[#fca5a5] px-3 py-1.5 font-semibold hover:bg-white ${commonStyles.focus}`}
              >
                다시 시도
              </button>
            )}
          </div>
        )}

        {loading ? (
          <p
            role="status"
            className="rounded-[12px] border border-[#e4e7eb] px-5 py-16 text-center text-[15px] text-[#6b7280]"
          >
            프로젝트를 불러오는 중입니다.
          </p>
        ) : projects.length > 0 ? (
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

function formatUpdatedLabel(updatedAt: string) {
  const updatedTime = Date.parse(updatedAt)
  if (!Number.isFinite(updatedTime)) return '수정일 정보 없음'
  const elapsedMinutes = Math.max(0, Math.floor((Date.now() - updatedTime) / 60_000))
  if (elapsedMinutes < 1) return '방금 수정됨'
  if (elapsedMinutes < 60) return `${elapsedMinutes}분 전 수정됨`
  const elapsedHours = Math.floor(elapsedMinutes / 60)
  if (elapsedHours < 24) return `${elapsedHours}시간 전 수정됨`
  const elapsedDays = Math.floor(elapsedHours / 24)
  if (elapsedDays < 30) return `${elapsedDays}일 전 수정됨`
  return new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium' }).format(updatedTime)
}

function mapApiProject(project: ApiProject): ProjectListItem {
  return {
    id: project.id,
    name: project.name,
    description: project.description ?? '',
    updatedLabel: formatUpdatedLabel(project.updatedAt),
    coverSrc: project.thumbnailUrl ? resolveApiResourceUrl(project.thumbnailUrl) : undefined,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    videoUrl: resolveApiResourceUrl(project.videoUrl),
    videoFileName: project.videoFileName || project.name,
    visibility: project.visibility,
  }
}

function ProjectListPageContent({ teamId }: { teamId?: string }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [teamName, setTeamName] = useState(
    () => (location.state as { teamName?: string } | null)?.teamName ?? '프로젝트 목록',
  )
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(Boolean(teamId))
  const [reloadCount, setReloadCount] = useState(0)
  const user = getCachedUser()
  const [projects, setProjects] = useState<ProjectListItem[]>([])

  const loadProjects = async (
    isActive: () => boolean = () => true,
    quiet = false,
  ) => {
    if (!teamId) {
      if (isActive()) {
        setLoading(false)
        setError('프로젝트를 불러올 팀을 찾을 수 없습니다.')
      }
      return
    }
    if (!quiet) {
      setLoading(true)
      setError('')
    }
    try {
      const [teamResponse, projectResponse] = await Promise.all([
        getTeam(teamId),
        getTeamProjects(teamId),
      ])
      if (!isActive()) return
      setTeamName(teamResponse.team.name)
      setProjects(
        projectResponse.projects
          .map(mapApiProject)
          .sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt)),
      )
    } catch (reason) {
      if (!isActive()) return
      if (reason instanceof ApiError && reason.status === 401) {
        navigate('/login', { replace: true })
        return
      }
      if (!quiet) setError(getApiErrorMessage(reason, '프로젝트를 불러오지 못했습니다.'))
    } finally {
      if (isActive() && !quiet) setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => loadProjects(() => active))
    return () => {
      active = false
    }
    // loadProjects is intentionally keyed by the team and explicit retry counter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teamId, reloadCount])

  useEffect(() => {
    let active = true
    let fetching = false
    const refresh = async () => {
      if (fetching || document.visibilityState !== 'visible') return
      fetching = true
      await loadProjects(() => active, true)
      fetching = false
    }
    const intervalId = window.setInterval(() => void refresh(), 5000)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      active = false
      window.clearInterval(intervalId)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
    // loadProjects is intentionally shared with the explicit initial load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teamId])

  const createProject = async ({
    name,
    description,
    video,
    thumbnail,
    visibility,
  }: ProjectCreateInput) => {
    if (!teamId) throw new Error('프로젝트를 만들 팀을 찾을 수 없습니다.')
    const thumbnailResponse = thumbnail ? await uploadProjectImage(thumbnail) : undefined
    const videoResponse = await uploadProjectVideo(video)
    const response = await createTeamProject(teamId, {
      name,
      description,
      ...(thumbnailResponse ? { thumbnailUrl: thumbnailResponse.url } : {}),
      videoUrl: videoResponse.url,
      videoFileName: videoResponse.fileName || video.name,
      visibility: visibility === 'team' ? 'TEAM' : 'SELECTED',
    })
    const createdProject = mapApiProject(response.project)
    setProjects((current) => [
      createdProject,
      ...current.filter((project) => project.id !== createdProject.id),
    ])
  }

  const handleLogout = async () => {
    try {
      await logout()
    } catch (logoutError) {
      setError('로그아웃에 실패했습니다. 계정 메뉴에서 다시 시도해 주세요.')
      throw logoutError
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
        loading={loading}
        error={error}
        onRetry={() => setReloadCount((count) => count + 1)}
        onOpenProject={(id) => {
          const project = projects.find((item) => item.id === id)
          if (project) {
            navigate(`/projects/${encodeURIComponent(project.id)}/work`, {
              state: {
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
