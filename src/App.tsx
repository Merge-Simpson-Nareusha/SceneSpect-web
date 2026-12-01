import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import LoginPage from './pages/LoginPage'
import PasswordResetPage from './pages/PasswordResetPage'
import PasswordChangePage from './pages/PasswordChangePage'
import SignupPage from './pages/SignupPage'
import SignupCodePage from './pages/SignupCodePage'
import TeamListPage from './pages/TeamListPage'
import ProjectWorkPage from './pages/ProjectWorkPage'
import ProjectListPage from './pages/ProjectListPage'
import TeamInvitationPage from './pages/TeamInvitationPage'
import { teamInvitationPath } from './services/pendingTeamInvitation'

const ProjectSettingsFlowPreview = import.meta.env.DEV
  ? lazy(() => import('./dev/ProjectSettingsFlowPreview'))
  : null

function App() {
  return (
    <BrowserRouter>
      <main className="min-h-svh">
        <Routes>
          <Route path="/" element={<SignupPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/signup/code" element={<SignupCodePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/password/forgot" element={<PasswordResetPage />} />
          <Route path="/password/reset" element={<PasswordChangePage />} />
          <Route path="/teams" element={<TeamListPage />} />
          <Route path={teamInvitationPath} element={<TeamInvitationPage />} />
          <Route path="/teams/:teamId/projects" element={<ProjectListPage />} />
          <Route path="/projects/work" element={<ProjectWorkPage />} />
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
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}

export default App
