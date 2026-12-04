import { useState } from 'react'
import { useNavigate } from 'react-router'
import previewCover from '../assets/images/project/preview-cover.jpg'
import NavigationHeader from '../components/layout/NavigationHeader'
import type { ProjectCreateInput } from '../components/project/ProjectCreateDialog'
import { ProjectListView } from '../pages/ProjectListPage'
import { addLocalProject, getLocalProjects, type LocalProject } from '../services/localProjects'

const teamKey = 'preview:project-settings'
const listPath = '/preview/projects'

if (getLocalProjects(teamKey).length === 0) {
  const now = new Date().toISOString()
  addLocalProject(teamKey, {
    id: 'settings-preview',
    name: '프로젝트 이름',
    description: '영상 분석과 피드백을 관리하는 프로젝트입니다.',
    status: 'inProgress',
    updatedLabel: '방금 수정됨',
    coverSrc: previewCover,
    createdAt: now,
    updatedAt: now,
    videoName: '',
    videoUrl: '',
  })
}

export default function ProjectSettingsFlowPreview() {
  const navigate = useNavigate()
  const [projects, setProjects] = useState(() => getLocalProjects(teamKey))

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
      coverSrc: thumbnail ? URL.createObjectURL(thumbnail) : undefined,
      createdAt: now,
      updatedAt: now,
    }
    setProjects(addLocalProject(teamKey, project))
  }

  return (
    <div className="min-h-svh bg-white">
      <NavigationHeader
        auth="guest"
        loginHref="/login"
        homeHref={listPath}
        links={[{ label: '프로젝트 목록 미리보기', href: listPath }]}
      />
      <ProjectListView
        teamName="팀 이름"
        previewMembers={[
          {
            userId: 'preview-1',
            nickname: '팀원 1',
            role: 'MEMBER',
            warningCount: 0,
            canCreateProjects: false,
            joinedAt: '',
          },
        ]}
        projects={projects}
        onCreateProject={createProject}
        onOpenProject={(id) => {
          const project = projects.find((item) => item.id === id)
          if (!project) return
          navigate('/projects/work', {
            state: {
              projectId: id,
              teamKey,
              teamName: '팀 이름',
              listPath,
              ...(project.videoUrl
                ? { draftVideo: { name: project.videoName, url: project.videoUrl, shared: true } }
                : {}),
            },
          })
        }}
      />
    </div>
  )
}
