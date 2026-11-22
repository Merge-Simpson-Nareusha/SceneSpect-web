import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import NavigationHeader from '../components/layout/NavigationHeader'
import { ApiError, getApiErrorMessage, resolveApiMediaUrl } from '../services/api'
import { getCachedUser, logout } from '../services/auth'
import { getProject } from '../services/projects'

type Project = Awaited<ReturnType<typeof getProject>>['project']

function ProjectDetail({ projectId }: { projectId: string }) {
  const navigate = useNavigate()
  const [user] = useState(getCachedUser)
  const [attempt, setAttempt] = useState(0)
  const [failedVideoUrl, setFailedVideoUrl] = useState<string>()
  const [result, setResult] = useState<{
    attempt: number
    project?: Project
    error?: string
  } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    getProject(projectId, controller.signal).then(
      ({ project }) => {
        if (!controller.signal.aborted) setResult({ attempt, project })
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        if (error instanceof ApiError && error.status === 401) {
          navigate('/login', { replace: true })
          return
        }
        setResult({ attempt, error: getApiErrorMessage(error, '프로젝트를 불러오지 못했습니다.') })
      },
    )
    return () => controller.abort()
  }, [attempt, navigate, projectId])

  const handleLogout = async () => {
    try {
      await logout()
    } catch {
      // 서버 응답에 관계없이 로컬 세션이 정리됩니다.
    }
    navigate('/login', { replace: true })
  }

  const project = result?.project
  const videoUrl = resolveApiMediaUrl(project?.videoUrl)
  const headerProps = { homeHref: '/teams', links: [{ label: '내 팀', href: '/teams' }] }
  return (
    <div className="min-h-svh bg-white text-[#16181d]">
      {user ? (
        <NavigationHeader
          {...headerProps}
          auth="signedIn"
          userName={user.nickname}
          email={user.email}
          profileHref="/mypage"
          settingsHref="/settings"
          onLogout={handleLogout}
        />
      ) : (
        <NavigationHeader {...headerProps} auth="guest" loginHref="/login" />
      )}
      <section className="mx-auto max-w-[1512px] px-5 py-[28px] lg:px-[60px]">
        <nav
          aria-label="현재 위치"
          className="mb-3 flex flex-wrap gap-3 text-[14px] text-[#646e7c]"
        >
          <Link to="/mypage" className="hover:underline">
            마이페이지
          </Link>
          {project && (
            <Link
              to={`/teams/${encodeURIComponent(project.teamId)}/projects`}
              className="hover:underline"
            >
              팀 프로젝트 목록
            </Link>
          )}
        </nav>
        <h1 className="text-[28px] font-semibold lg:text-[32px]">
          {project?.name ?? '프로젝트 상세'}
        </h1>
        {result?.attempt !== attempt ? (
          <p role="status" className="mt-5 text-[14px] text-[#646e7c]">
            프로젝트를 불러오는 중입니다.
          </p>
        ) : result.error ? (
          <div className="mt-5 rounded-[12px] border border-[#e4e8ef] p-5 text-[14px]">
            <p role="alert">{result.error}</p>
            <button
              type="button"
              className="mt-3 font-semibold text-[#2864e9] hover:underline"
              onClick={() => setAttempt(attempt + 1)}
            >
              다시 시도
            </button>
          </div>
        ) : (
          project && (
            <>
              {project.description && (
                <p className="mt-2 text-[15px] text-[#646e7c]">{project.description}</p>
              )}
              <section
                className="mt-6 overflow-hidden rounded-[12px] border border-[#e4e8ef] bg-[#f5f6f8]"
                aria-label="프로젝트 영상"
              >
                {videoUrl ? (
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    src={videoUrl}
                    poster={resolveApiMediaUrl(project.thumbnailUrl)}
                    className="max-h-[70svh] w-full bg-black"
                    aria-label={`${project.name} 영상`}
                  onError={() => setFailedVideoUrl(videoUrl)}
                  />
                ) : (
                  <p className="p-8 text-center text-[14px] text-[#646e7c]">
                    등록된 영상이 없어요.
                  </p>
                )}
              {videoUrl && failedVideoUrl === videoUrl && (
                <p role="alert" className="p-4 text-center text-[14px] text-[#b42318]">
                  영상을 재생할 수 없습니다.
                </p>
              )}
              </section>
            </>
          )
        )}
      </section>
    </div>
  )
}

export default function ServerProjectWorkPage() {
  const { projectId } = useParams<{ projectId: string }>()
  return <ProjectDetail key={projectId} projectId={projectId ?? ''} />
}
