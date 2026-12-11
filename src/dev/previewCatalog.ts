import type { ComponentType } from 'react'

type PreviewEntry = {
  id: string
  title: string
  description: string
  wide?: boolean
  load: () => Promise<{ default: ComponentType }>
}

type PreviewGroup = {
  title: string
  entries: PreviewEntry[]
}

export const previewGroups: PreviewGroup[] = [
  {
    title: '공통 UI',
    entries: [
      {
        id: 'common',
        title: '공통 컴포넌트',
        description: '버튼, 계정 메뉴, 로고',
        load: () => import('./CommonPreviewPage'),
      },
      {
        id: 'header',
        title: '헤더',
        description: '로그인 상태별 내비게이션',
        wide: true,
        load: () => import('./HeaderPreviewPage'),
      },
      {
        id: 'intro',
        title: '영상 컨트롤',
        description: '재생 버튼과 타임라인',
        load: () => import('./IntroPreviewPage'),
      },
      {
        id: 'errors',
        title: '오류 화면',
        description: '권한, 세션, 서버 오류',
        load: () => import('./ErrorPreviewPage'),
      },
    ],
  },
  {
    title: '팀과 프로젝트',
    entries: [
      {
        id: 'team',
        title: '팀 관리',
        description: '팀 카드, 정렬, 초대와 설정',
        load: () => import('./TeamPreviewPage'),
      },
      {
        id: 'project',
        title: '프로젝트 카드',
        description: '기본 카드와 마우스 오버 상태',
        load: () => import('./ProjectPreviewPage'),
      },
      {
        id: 'upload',
        title: '프로젝트 업로드',
        description: '진행률, 업로드 완료, 등록과 재시도',
        load: () => import('./UploadPreviewPage'),
      },
      {
        id: 'work',
        title: '프로젝트 검토',
        description: '장면, 이슈, 체크리스트와 버전',
        load: () => import('./ProjectWorkPreviewPage'),
      },
      {
        id: 'project-settings',
        title: '프로젝트 설정',
        description: '프로젝트 정보와 상태 편집',
        load: () => import('./ProjectSettingsPreviewPage'),
      },
      {
        id: 'settings',
        title: '개인 설정 컴포넌트',
        description: '프로필 편집과 테마 옵션',
        load: () => import('./SettingsPreviewPage'),
      },
    ],
  },
  {
    title: '전체 화면',
    entries: [
      {
        id: 'pages',
        title: '화면별 사용 흐름',
        description: '로그인, 가입, 팀과 영상 검토 화면',
        wide: true,
        load: () => import('./FullPagesPreview'),
      },
      {
        id: 'project-list',
        title: '프로젝트 목록',
        description: '프로젝트 생성과 정렬을 체험하는 목록',
        wide: true,
        load: () => import('./ProjectListPreviewPage'),
      },
      {
        id: 'personal-settings',
        title: '개인 설정 화면',
        description: '계정, 프로필, 디스플레이 설정',
        wide: true,
        load: () => import('./PersonalSettingsPreviewPage'),
      },
    ],
  },
]

export const previewEntries = previewGroups.flatMap(({ entries }) => entries)
export type { PreviewEntry }
