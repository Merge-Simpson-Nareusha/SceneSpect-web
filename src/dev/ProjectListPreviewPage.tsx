import { useEffect, useRef, useState } from 'react'
import previewCover from '../assets/images/project/preview-cover.jpg'
import NavigationHeader from '../components/layout/NavigationHeader'
import type { ProjectCreateInput } from '../components/project/ProjectCreateDialog'
import { ProjectListView, type ProjectListItem } from '../pages/ProjectListPage'
import type { ApiTeamMember } from '../services/teams'

const previewMembers: ApiTeamMember[] = [
  {
    userId: 'preview-1',
    nickname: '팀원 1',
    role: 'LEADER',
    warningCount: 0,
    canCreateProjects: true,
    joinedAt: '',
  },
  {
    userId: 'preview-2',
    nickname: '팀원 2',
    role: 'MEMBER',
    warningCount: 0,
    canCreateProjects: false,
    joinedAt: '',
  },
  {
    userId: 'preview-3',
    nickname: '팀원 3',
    role: 'MEMBER',
    warningCount: 0,
    canCreateProjects: false,
    joinedAt: '',
  },
  {
    userId: 'preview-4',
    nickname: '팀원 4',
    role: 'MEMBER',
    warningCount: 0,
    canCreateProjects: false,
    joinedAt: '',
  },
  {
    userId: 'preview-5',
    nickname: '팀원 5',
    role: 'MEMBER',
    warningCount: 0,
    canCreateProjects: false,
    joinedAt: '',
  },
]

const recentOrder = [4, 1, 7, 2, 9, 3, 6, 5, 8]
const projects: ProjectListItem[] = Array.from({ length: 9 }, (_, index): ProjectListItem => {
  const daysAgo = ((index * 4) % 9) + 1
  return {
    id: String(index + 1),
    name: `프로젝트 이름 ${index + 1}`,
    description: '프로젝트 설명프로젝트 설명프로젝트 설명...',
    status: index === 2 ? 'paused' : index === 5 ? 'completed' : 'inProgress',
    updatedLabel: `${daysAgo}일 전 수정됨`,
    createdAt: new Date(2026, 0, index + 1).toISOString(),
    updatedAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString(),
    coverSrc: previewCover,
  }
}).sort(
  (left, right) => recentOrder.indexOf(Number(left.id)) - recentOrder.indexOf(Number(right.id)),
)

export default function ProjectListPreviewPage() {
  const [visibleProjects, setVisibleProjects] = useState(projects)
  const thumbnailUrls = useRef(new Set<string>())

  useEffect(() => {
    const urls = thumbnailUrls.current
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  const createProject = ({ name, description, thumbnail }: ProjectCreateInput) => {
    const coverSrc = thumbnail ? URL.createObjectURL(thumbnail) : previewCover
    if (thumbnail) thumbnailUrls.current.add(coverSrc)
    const now = new Date().toISOString()
    setVisibleProjects((current) => [
      {
        id: crypto.randomUUID(),
        name,
        description,
        status: 'inProgress',
        updatedLabel: '방금 수정됨',
        coverSrc,
        createdAt: now,
        updatedAt: now,
      },
      ...current,
    ])
  }

  return (
    <div className="min-h-svh bg-[var(--theme-surface,#fff)]">
      <NavigationHeader
        auth="signedIn"
        userName="이름임"
        email=""
        profileHref="#profile"
        settingsHref="#settings"
        onLogout={() => undefined}
        homeHref="?preview=project-list"
        links={[
          { label: '서비스', href: '#service' },
          { label: '프로젝트 소개', href: '#projects' },
          { label: '팀 소개', href: '#team' },
        ]}
      />
      <ProjectListView
        teamName="팀 이름"
        previewMembers={previewMembers}
        projects={visibleProjects}
        onOpenProject={() => window.location.assign('/projects/work')}
        onCreateProject={createProject}
      />
    </div>
  )
}
