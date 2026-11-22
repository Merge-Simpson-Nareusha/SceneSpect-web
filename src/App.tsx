import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import LoginPage from './pages/LoginPage'
import PasswordResetPage from './pages/PasswordResetPage'
import PasswordChangePage from './pages/PasswordChangePage'
import SignupPage from './pages/SignupPage'
import TeamListPage from './pages/TeamListPage'
import ProjectWorkPage from './pages/ProjectWorkPage'
import ProjectListPage from './pages/ProjectListPage'
import PersonalSettingsPage from './pages/PersonalSettingsPage'
import MyPage from './pages/MyPage'
import ServerProjectWorkPage from './pages/ServerProjectWorkPage'
import { changeAccountPassword } from './services/auth'

function App() {
  return (
    <BrowserRouter>
      <main className="min-h-svh">
        <Routes>
          <Route path="/" element={<SignupPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/password/forgot" element={<PasswordResetPage />} />
          <Route path="/password/reset" element={<PasswordChangePage />} />
          <Route path="/teams" element={<TeamListPage />} />
          <Route path="/teams/:teamId/projects" element={<ProjectListPage />} />
          <Route path="/settings/:section?" element={<PersonalSettingsPage />} />
          <Route
            path="/settings/password"
            element={<PasswordChangePage changeAuthenticatedPassword={changeAccountPassword} />}
          />
          <Route path="/mypage" element={<MyPage />} />
          <Route path="/projects/work" element={<ProjectWorkPage />} />
          <Route path="/projects/:projectId/work" element={<ServerProjectWorkPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}

export default App
