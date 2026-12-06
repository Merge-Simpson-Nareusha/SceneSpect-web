import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import '../components/layout/displayTheme.css'

// 이 HTML은 개발 서버에서만 사용하며 기본 배포 빌드의 진입점에 포함하지 않습니다.
if (import.meta.env.DEV) {
  const params = new URLSearchParams(window.location.search)
  const preview = params.get('preview')
  const dark = params.get('theme') === 'dark'
  if (dark) document.documentElement.dataset.colorScheme = 'dark'
  document.title =
    preview === 'errors'
      ? 'SceneSpect · 오류 화면 미리보기'
      : preview === 'project-list'
      ? 'SceneSpect · 프로젝트 목록 미리보기'
      : preview === 'project-settings'
        ? 'SceneSpect · 07 프로젝트 설정 컴포넌트 미리보기'
        : preview === 'work'
          ? 'SceneSpect · 06 프로젝트 작업 컴포넌트 미리보기'
          : preview === 'settings'
            ? 'SceneSpect · 05 개인 설정 컴포넌트 미리보기'
            : preview === 'project'
              ? 'SceneSpect · 04 프로젝트 카드 미리보기'
              : preview === 'team'
                ? 'SceneSpect · 03 팀 관리 컴포넌트 미리보기'
                : preview === 'intro'
                  ? 'SceneSpect · 01 소개 컴포넌트 미리보기'
                  : preview === 'header'
                    ? 'SceneSpect · 헤더 미리보기'
                    : preview === 'personal-settings'
                      ? 'SceneSpect · 개인 설정 전체 화면 미리보기'
                      : preview === 'pages'
                        ? 'SceneSpect · 전체 화면 미리보기'
                        : 'SceneSpect · 00 공통 컴포넌트 미리보기'

  const { default: Preview } =
    preview === 'errors'
      ? await import('./ErrorPreviewPage')
      : preview === 'project-list'
      ? await import('./ProjectListPreviewPage')
      : preview === 'project-settings'
        ? await import('./ProjectSettingsPreviewPage')
        : preview === 'work'
          ? await import('./ProjectWorkPreviewPage')
          : preview === 'settings'
            ? await import('./SettingsPreviewPage')
            : preview === 'project'
              ? await import('./ProjectPreviewPage')
              : preview === 'team'
                ? await import('./TeamPreviewPage')
                : preview === 'intro'
                  ? await import('./IntroPreviewPage')
                  : preview === 'header'
                    ? await import('./HeaderPreviewPage')
                    : preview === 'personal-settings'
                      ? await import('./PersonalSettingsPreviewPage')
                      : preview === 'pages'
                        ? await import('./FullPagesPreview')
                        : await import('./CommonPreviewPage')

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      {dark ? (
        <div id="site-page-content" className="min-h-svh">
          <Preview />
        </div>
      ) : (
        <Preview />
      )}
    </StrictMode>,
  )
}
