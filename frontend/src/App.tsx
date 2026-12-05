import type { ReactElement } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { ROLE_CONFIGS, buildNavPath } from './config/navigation'
import { AuthProvider } from './context/AuthContext'
import { LabDataProvider } from './context/LabDataContext'
import { AuditLogsPage } from './pages/AuditLogsPage'
import { FacultyDashboardPage } from './pages/FacultyDashboardPage'
import { IssueSolutionPage } from './pages/IssueSolutionPage'
import { LabSystemsPage } from './pages/LabSystemsPage'
import { LabTechnicianDashboardPage } from './pages/LabTechnicianDashboardPage'
import { SettingsPage } from './pages/SettingsPage'
import { ShellSectionPage } from './pages/ShellSectionPage'
import { SuperAdminDashboardPage } from './pages/SuperAdminDashboardPage'
import { SystemStatusPage } from './pages/SystemStatusPage'
import { UserManagementPage } from './pages/UserManagementPage'
import { LabTechnicianSignupPage } from './pages/auth/LabTechnicianSignupPage'
import { RoleLoginPage } from './pages/auth/RoleLoginPage'
import { SuperAdminSignupPage } from './pages/auth/SuperAdminSignupPage'
import { WelcomePage } from './pages/auth/WelcomePage'
import type { NavItem, RoleConfig } from './types/navigation'

function renderRolePage(role: RoleConfig, item: NavItem): ReactElement {
  switch (item.id) {
    case 'dashboard':
      if (role.id === 'super-admin') return <SuperAdminDashboardPage />
      if (role.id === 'lab-technician') return <LabTechnicianDashboardPage />
      return <FacultyDashboardPage />
    case 'lab-systems':
      if (role.id === 'lab-technician') return <LabSystemsPage />
      break
    case 'system-status':
      return <SystemStatusPage roleId={role.id} />
    case 'issue-solution':
      return <IssueSolutionPage roleId={role.id} />
    case 'audit-logs':
      if (role.id !== 'faculty') return <AuditLogsPage roleId={role.id} />
      break
    case 'settings':
      if (role.id === 'super-admin') return <SettingsPage />
      break
    case 'user-management':
      if (role.id === 'super-admin') return <UserManagementPage />
      break
  }

  return <ShellSectionPage role={role} item={item} />
}

function App() {
  return (
    <AuthProvider>
      <LabDataProvider>
        <Routes>
          {/* Welcome, role selection, login, and controlled sign-up routes */}
          <Route path="/" element={<WelcomePage />} />
          <Route path="/login/super-admin" element={<RoleLoginPage roleId="super-admin" />} />
          <Route
            path="/login/lab-technician"
            element={<RoleLoginPage roleId="lab-technician" />}
          />
          <Route path="/login/faculty" element={<RoleLoginPage roleId="faculty" />} />
          <Route path="/signup/super-admin" element={<SuperAdminSignupPage />} />
          <Route path="/signup/lab-technician" element={<LabTechnicianSignupPage />} />
          <Route path="/signup/faculty" element={<Navigate to="/login/faculty" replace />} />

          {/* Removed Lab Technician Settings redirects cleanly to Lab Technician dashboard */}
          <Route
            path="/lab-technician/settings"
            element={<Navigate to="/lab-technician" replace />}
          />

          {/* Role workspace routes inside shared INFRAMIND AI AppShell */}
          <Route
            path="/*"
            element={
              <AppShell>
                <Routes>
                  {ROLE_CONFIGS.flatMap((role) =>
                    role.navItems.map((item) => (
                      <Route
                        key={`${role.id}-${item.id}`}
                        path={buildNavPath(role, item).slice(1)}
                        element={renderRolePage(role, item)}
                      />
                    )),
                  )}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </AppShell>
            }
          />
        </Routes>
      </LabDataProvider>
    </AuthProvider>
  )
}

export default App
