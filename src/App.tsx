import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router'
import LoginPage from './pages/LoginPage'
import PasswordResetPage from './pages/PasswordResetPage'
import PasswordChangePage from './pages/PasswordChangePage'
import SignupPage from './pages/SignupPage'
import SignupCodePage from './pages/SignupCodePage'
import TeamListPage from './pages/TeamListPage'
import ProjectWorkPage from './pages/ProjectWorkPage'
import IntroPage from './pages/IntroPage'
import ProjectListPage from './pages/ProjectListPage'
import TeamIntroPage from './pages/TeamIntroPage'
import TeamInvitationPage from './pages/TeamInvitationPage'
import OAuthCallbackPage from './pages/OAuthCallbackPage'
import OAuthSignupPage from './pages/OAuthSignupPage'
import OAuthErrorPage from './pages/OAuthErrorPage'
import MyPage from './pages/MyPage'
import PersonalSettingsPage from './pages/PersonalSettingsPage'
import { changeAccountPassword } from './services/auth'
import DisplayThemeSync from './components/layout/DisplayThemeSync'
import PageMetadata from './components/layout/PageMetadata'
import SiteScrollbar from './components/layout/SiteScrollbar'
import { teamInvitationPath } from './services/pendingTeamInvitation'
import ErrorPage from './pages/ErrorPage'
import ErrorBoundary from './components/feedback/ErrorBoundary'

const FpsFistsPage = lazy(() => import('./pages/FpsFistsPage'))
const ProjectSettingsFlowPreview = import.meta.env.DEV
  ? lazy(() => import('./dev/ProjectSettingsFlowPreview'))
  : null

function AppRoutes() {
  const location = useLocation()
  return (
    <ErrorBoundary key={location.key}>
      <Routes>
        <Route path="/" element={<IntroPage />} />
        <Route path="/about/team" element={<TeamIntroPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/signup/code" element={<SignupCodePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/oauth/callback" element={<OAuthCallbackPage />} />
        <Route path="/oauth/complete" element={<OAuthSignupPage />} />
        <Route path="/oauth/error" element={<OAuthErrorPage />} />
        <Route path="/password/forgot" element={<PasswordResetPage />} />
        <Route path="/password/reset" element={<PasswordChangePage />} />
        <Route path="/mypage" element={<MyPage />} />
        <Route
          path="/settings/password"
          element={<PasswordChangePage changeAuthenticatedPassword={changeAccountPassword} />}
        />
        <Route path="/settings/:section?" element={<PersonalSettingsPage />} />
        <Route path="/teams" element={<TeamListPage />} />
        <Route path={teamInvitationPath} element={<TeamInvitationPage />} />
        <Route path="/teams/:teamId/projects" element={<ProjectListPage />} />
        <Route path="/projects/:projectId/work" element={<ProjectWorkPage />} />
        <Route path="/projects/work" element={<ProjectWorkPage />} />
        <Route
          path="/preview/fps-fists"
          element={
            <Suspense fallback={null}>
              <FpsFistsPage />
            </Suspense>
          }
        />
        {ProjectSettingsFlowPreview && (
          <Route
            path="/preview/projects"
            element={
              <Suspense fallback={null}>
                <ProjectSettingsFlowPreview />
              </Suspense>
            }
          />
        )}
        <Route path="/404" element={<ErrorPage kind="notFound" />} />
        <Route path="/403" element={<ErrorPage kind="forbidden" />} />
        <Route path="/500" element={<ErrorPage kind="server" />} />
        <Route path="/503" element={<ErrorPage kind="unavailable" />} />
        <Route path="/network-error" element={<ErrorPage kind="network" />} />
        <Route path="/session-expired" element={<ErrorPage kind="sessionExpired" />} />
        <Route path="*" element={<ErrorPage />} />
      </Routes>
    </ErrorBoundary>
  )
}

function App() {
  return (
    <BrowserRouter>
      <PageMetadata />
      <DisplayThemeSync />
      <main id="site-page-content" className="min-h-svh">
        <AppRoutes />
      </main>
      <SiteScrollbar />
    </BrowserRouter>
  )
}

export default App
