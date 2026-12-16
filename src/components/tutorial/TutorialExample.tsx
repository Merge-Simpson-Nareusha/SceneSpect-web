import previewCover from '../../assets/images/project/preview-cover.jpg'
import previewVideo from '../../assets/intro/big-call-of-duty.mp4'
import { ProjectListView, type ProjectListItem } from '../../pages/ProjectListPage'
import ProjectWorkPage, { type ReviewIssue } from '../../pages/ProjectWorkPage'
import type { TutorialStep } from './tutorialContext'

const createdAt = '2026-01-01T00:00:00Z'
const project: ProjectListItem = {
  id: 'tutorial-project',
  name: '예제 영상 검토',
  description: '팀과 함께 검토할 장면을 찾아보는 프로젝트입니다.',
  status: 'inProgress',
  updatedLabel: '방금 수정됨',
  coverSrc: previewCover,
  createdAt,
  updatedAt: createdAt,
}
const sampleIssue: ReviewIssue = {
  id: 'tutorial-issue',
  time: 2,
  title: '오프닝 자막 확인',
  description: '자막과 배경의 대비를 확인해 주세요.',
  author: '예제 팀원',
  ownerId: 'tutorial-teammate',
  commentCount: 1,
  comments: [
    {
      id: 'tutorial-comment',
      authorNickname: '예제 팀원',
      createdBy: 'tutorial-teammate',
      body: '자막에 어두운 배경을 넣으면 더 잘 보여요.',
      createdAt,
    },
  ],
}
const sampleUser = {
  id: 'tutorial-user',
  nickname: '예제 사용자',
  username: 'tutorial',
  email: 'tutorial@example.com',
}

export default function TutorialExample({
  screen,
}: {
  screen: NonNullable<TutorialStep['screen']>
}) {
  return (
    <div className="min-h-svh bg-[var(--theme-surface,#fff)]">
      <p className="border-b border-[var(--theme-border,#e3e6eb)] bg-[var(--theme-canvas,#f5f6f8)] px-5 py-2.5 text-sm text-[var(--theme-muted,#526071)] sm:px-8">
        튜토리얼용 예제 프로젝트
      </p>
      {screen === 'projects' ? (
        <ProjectListView teamName="예제 팀" projects={[project]} onOpenProject={() => undefined} />
      ) : (
        <ProjectWorkPage
          account={{ user: sampleUser, onLogout: () => undefined }}
          projectName={project.name}
          initialDraft={{ name: '검토 예제.mp4', url: previewVideo }}
          initialIssues={[sampleIssue]}
          exampleAnalysis={{
            time: 2,
            message: '오프닝 자막이 배경과 겹치는 구간을 확인해 보세요.',
          }}
        />
      )}
    </div>
  )
}
