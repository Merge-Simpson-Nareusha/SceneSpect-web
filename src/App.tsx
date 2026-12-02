import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import LoginPage from './pages/LoginPage'
import PasswordResetPage from './pages/PasswordResetPage'
import PasswordChangePage from './pages/PasswordChangePage'
import SignupPage from './pages/SignupPage'
import TeamListPage from './pages/TeamListPage'
import ProjectWorkPage from './pages/ProjectWorkPage'
import IntroPage from './pages/IntroPage'
import ProjectListPage from './pages/ProjectListPage'
import TeamIntroPage from './pages/TeamIntroPage'
import SiteScrollbar from './components/layout/SiteScrollbar'

const FpsFistsPage = lazy(() => import('./pages/FpsFistsPage'))
const ProjectSettingsFlowPreview = import.meta.env.DEV
  ? lazy(() => import('./dev/ProjectSettingsFlowPreview'))
  : null

function App() {
  return (
    <BrowserRouter>
      <main id="site-page-content" className="min-h-svh">
        <Routes>
          <Route path="/" element={<IntroPage />} />
          <Route path="/about/team" element={<TeamIntroPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/password/forgot" element={<PasswordResetPage />} />
          <Route path="/password/reset" element={<PasswordChangePage />} />
          <Route path="/teams" element={<TeamListPage />} />
          <Route path="/teams/:teamId/projects" element={<ProjectListPage />} />
          <Route path="/projects/work" element={<ProjectWorkPage />} />
          <Route
            path="/preview/fps-fists"
            element={<Suspense fallback={null}><FpsFistsPage /></Suspense>}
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
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <SiteScrollbar />
    </BrowserRouter>
  )
}

export default App
