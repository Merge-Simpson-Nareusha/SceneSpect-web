import previewCover from '../assets/images/project/preview-cover.jpg'
import previewVideo from '../assets/intro/big-call-of-duty.mp4'
import type { MyNotification, MyProject } from '../pages/MyPage'
import type { ReviewIssue } from '../pages/ProjectWorkPage'
import type { SignupRequests } from '../pages/SignupPage'
import type { AuthUser } from '../services/auth'
import type { ApiTeam } from '../services/teams'

const createdAt = '2026-11-01T00:00:00.000Z'
export const sampleUser = {
  id: 'preview-user',
  nickname: '김하늘',
  username: 'haneul',
  email: 'haneul@example.com',
  displayTheme: 'light',
  role: 'USER',
  status: 'ACTIVE',
  emailVerified: true,
  createdAt,
} satisfies AuthUser

export const sampleTeams: ApiTeam[] = [
  {
    id: 'studio',
    name: 'SceneSpect 스튜디오',
    description: '영상 제작과 리뷰를 함께 진행하는 팀',
    memberCount: 6,
    role: 'LEADER',
    youtubeUrl: '',
    guideline: '',
    createdAt,
    updatedAt: createdAt,
  },
  {
    id: 'media',
    name: '미디어 기획팀',
    description: '채널 콘텐츠와 캠페인 영상 기획',
    memberCount: 4,
    role: 'MEMBER',
    youtubeUrl: '',
    guideline: '',
    createdAt,
    updatedAt: createdAt,
  },
]

export const sampleProjects: MyProject[] = [
  {
    id: 'intro',
    teamId: 'studio',
    name: '서비스 소개 영상',
    description: '팀 피드백을 바탕으로 소개 영상 편집 중',
    status: 'inProgress',
    updatedLabel: '오늘 수정됨',
    coverSrc: previewCover,
    draftVideo: { name: '서비스 소개 영상.mp4', url: previewVideo, shared: false },
    createdAt,
    updatedAt: '2026-11-20T00:00:00.000Z',
  },
  {
    id: 'campaign',
    teamId: 'media',
    name: '브랜드 캠페인 영상',
    description: '캠페인 영상 초안 검토',
    status: 'inProgress',
    updatedLabel: '어제 수정됨',
    createdAt,
    updatedAt: '2026-11-19T00:00:00.000Z',
  },
  {
    id: 'teaser',
    teamId: 'studio',
    name: '서비스 티저',
    description: '공개용 티저 편집본',
    status: 'completed',
    updatedLabel: '편집 완료',
    createdAt,
    updatedAt: createdAt,
  },
]

export const sampleNotifications: MyNotification[] = [
  {
    id: 'opinion-intro',
    projectId: 'intro',
    projectName: '서비스 소개 영상',
    author: '이서윤',
    message: '오프닝 자막을 조금 더 오래 보여주면 좋겠어요.',
    timeLabel: '10분 전',
    unread: true,
  },
  {
    id: 'opinion-campaign',
    projectId: 'campaign',
    projectName: '브랜드 캠페인 영상',
    author: '박준호',
    message: '마지막 컷의 로고 위치를 확인해 주세요.',
    timeLabel: '1시간 전',
    unread: true,
  },
]

export const sampleReviews: Record<string, ReviewIssue[]> = Object.fromEntries(
  sampleNotifications.map((notice, index) => [
    notice.projectId,
    [
      {
        id: 'fixture-issue',
        time: index === 0 ? 2 : 42,
        title: index === 0 ? '오프닝 자막' : '마지막 컷 로고',
        ...(notice.projectId === 'intro' ? { position: { x: 0.5, y: 0.8 } } : {}),
        author: notice.author,
        ownerId: index === 0 ? sampleUser.id : notice.id,
        commentCount: 1,
        comments: [{ id: 'fixture-comment', authorNickname: notice.author, createdBy: notice.id, body: notice.message, createdAt }],
      },
    ],
  ]),
)

export const previewSignupRequests: SignupRequests = {
  startSignup: async () => ({ signupSessionId: 'preview-session' }),
  updateSignupEmail: async (signupSessionId, email) => ({ signupSessionId, email }),
  setSignupPassword: async () => ({ next: 'email_verification' }),
  sendSignupVerificationCode: async () => ({ expiresIn: 300, resendAfter: 0 }),
  verifySignupEmail: async (_session, code) => ({ verified: code === '123456', next: 'terms' }),
  getSignupTerms: async () => ({
    terms: [
      {
        id: 'service',
        code: 'service',
        title: '서비스 이용약관',
        content: '회원가입 화면 확인용 샘플 약관입니다.',
        required: true,
        version: 'preview',
      },
      {
        id: 'privacy',
        code: 'privacy',
        title: '개인정보 처리 안내',
        content: '화면 확인용 샘플 개인정보 처리 안내입니다.',
        required: true,
        version: 'preview',
      },
    ],
  }),
  completeSignup: async () => ({
    accessToken: '',
    tokenType: 'Bearer',
    expiresIn: 0,
    user: sampleUser,
  }),
}
