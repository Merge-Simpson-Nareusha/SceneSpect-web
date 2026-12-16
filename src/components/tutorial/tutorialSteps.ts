import type { TutorialStep } from './tutorialContext'

const projectTutorialSteps: readonly TutorialStep[] = [
  {
    screen: 'projects',
    target: 'create-project',
    title: '새 프로젝트 만들기',
    description:
      '새 프로젝트를 누르고 이름과 검토할 영상을 등록하세요. 프로젝트는 선택한 팀에 추가돼요.',
  },
  {
    screen: 'projects',
    target: 'project-card',
    title: '프로젝트 작업 화면 열기',
    description:
      '프로젝트 카드에서 작업 상태를 확인하고, 카드를 눌러 영상을 검토할 수 있어요. 다음 단계부터는 이 예제 프로젝트를 열어 볼게요.',
  },
  {
    screen: 'review',
    target: 'review-timeline',
    title: '타임라인에서 장면 찾기',
    description:
      '재생 위치를 옮겨 장면을 찾으세요. 타임라인의 표시를 누르면 그 시점에 남겨진 이슈를 볼 수 있어요.',
  },
  {
    screen: 'review',
    target: 'review-ai',
    title: 'AI 검토 의견 살펴보기',
    description:
      'AI 분석이 끝나면 이곳에 검토 후보와 이유가 표시돼요. 해당 장면으로 이동해 직접 확인하세요.',
  },
  {
    screen: 'review',
    target: 'review-add-issue',
    title: '현재 장면에 이슈 남기기',
    description:
      '확인이 필요한 장면에서 이 버튼을 누르세요. 이슈 제목을 적고, 필요하면 영상 안의 위치도 지정할 수 있어요.',
  },
  {
    screen: 'review',
    target: 'review-comments',
    title: '댓글로 의견 나누기',
    description:
      '이슈의 댓글 버튼을 열면 같은 장면에 대한 팀원의 의견을 확인하고 답글을 남길 수 있어요.',
  },
  {
    screen: 'review',
    target: 'review-versions',
    title: '수정본과 이전 버전 확인하기',
    description:
      '버전 탭에서 지금 검토 중인 영상과 이전 버전을 확인하세요. 수정 영상은 상단의 수정본 선택으로 등록할 수 있어요.',
  },
]

export const teamTutorialSteps: readonly TutorialStep[] = [
  {
    target: 'create-team',
    title: '팀 만들기',
    description: '새 팀에서 검토를 함께할 팀을 만들거나, 받은 코드로 기존 팀에 참가할 수 있어요.',
  },
  {
    target: 'team-settings',
    fallbackTarget: 'teams-heading',
    title: '팀원 초대하기',
    description: '팀 카드의 더보기 메뉴에서 팀 설정을 열면 함께 검토할 팀원을 초대할 수 있어요.',
  },
  {
    target: 'team-card',
    fallbackTarget: 'teams-heading',
    title: '팀의 프로젝트 목록 열기',
    description:
      '팀 카드를 누르면 그 팀의 프로젝트 목록이 열려요. 예제 프로젝트로 다음 단계를 살펴볼게요.',
  },
  ...projectTutorialSteps,
  {
    target: 'account-menu',
    title: '튜토리얼 다시 보기',
    description: '계정 메뉴에서 설정을 열고 화면 및 사용 환경의 튜토리얼을 다시 볼 수 있어요.',
  },
]

export const invitationTutorialSteps: readonly TutorialStep[] = [
  {
    target: 'team-invitation',
    title: '초대받은 팀에서 시작하기',
    description:
      '초대를 수락하면 팀의 프로젝트 목록이 열려요. 예제 프로젝트로 목록과 영상 검토 화면을 먼저 살펴볼게요.',
  },
  ...projectTutorialSteps,
]
