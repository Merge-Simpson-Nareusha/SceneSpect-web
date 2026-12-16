import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router'
import { changeAccountPassword } from './services/auth'
import DisplayThemeSync from './components/layout/DisplayThemeSync'
import PageMetadata from './components/layout/PageMetadata'
import SiteScrollbar from './components/layout/SiteScrollbar'
import { teamInvitationPath } from './services/pendingTeamInvitation'
import ErrorPage from './pages/ErrorPage'
import ErrorBoundary from './components/feedback/ErrorBoundary'
import TutorialProvider from './components/tutorial/TutorialProvider'

const LoginPage = lazy(() => import('./pages/LoginPage'))
const PasswordResetPage = lazy(() => import('./pages/PasswordResetPage'))
const PasswordChangePage = lazy(() => import('./pages/PasswordChangePage'))
const SignupPage = lazy(() => import('./pages/SignupPage'))
const SignupCodePage = lazy(() => import('./pages/SignupCodePage'))
const TeamListPage = lazy(() => import('./pages/TeamListPage'))
const ProjectWorkPage = lazy(() => import('./pages/ProjectWorkPage'))
const IntroPage = lazy(() => import('./pages/IntroPage'))
const ProjectListPage = lazy(() => import('./pages/ProjectListPage'))
const TeamIntroPage = lazy(() => import('./pages/TeamIntroPage'))
const TeamInvitationPage = lazy(() => import('./pages/TeamInvitationPage'))
const OAuthCallbackPage = lazy(() => import('./pages/OAuthCallbackPage'))
const OAuthSignupPage = lazy(() => import('./pages/OAuthSignupPage'))
const OAuthErrorPage = lazy(() => import('./pages/OAuthErrorPage'))
const MyPage = lazy(() => import('./pages/MyPage'))
const PersonalSettingsPage = lazy(() => import('./pages/PersonalSettingsPage'))
const FpsFistsPage = lazy(() => import('./pages/FpsFistsPage'))
const ProjectSettingsFlowPreview = import.meta.env.DEV
  ? lazy(() => import('./dev/ProjectSettingsFlowPreview'))
  : null

function AppRoutes() {
  const location = useLocation()
  return (
    <ErrorBoundary key={location.key}>
      <Suspense fallback={null}>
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
          <Route path="/preview/fps-fists" element={<FpsFistsPage />} />
          {ProjectSettingsFlowPreview && (
            <Route path="/preview/projects" element={<ProjectSettingsFlowPreview />} />
          )}
          <Route path="/404" element={<ErrorPage kind="notFound" />} />
          <Route path="/403" element={<ErrorPage kind="forbidden" />} />
          <Route path="/500" element={<ErrorPage kind="server" />} />
          <Route path="/503" element={<ErrorPage kind="unavailable" />} />
          <Route path="/network-error" element={<ErrorPage kind="network" />} />
          <Route path="/session-expired" element={<ErrorPage kind="sessionExpired" />} />
          <Route path="*" element={<ErrorPage />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}

function App() {
  return (
    <BrowserRouter>
      <PageMetadata />
      <DisplayThemeSync />
      <main id="site-page-content" className="min-h-svh">
        <TutorialProvider>
          <AppRoutes />
        </TutorialProvider>
      </main>
      <SiteScrollbar />
    </BrowserRouter>
  )
}

export default App
