import type { ReactElement } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { ROLE_CONFIGS, buildNavPath } from './config/navigation'
import { LabDataProvider } from './context/LabDataContext'
import { AuditLogsPage } from './pages/AuditLogsPage'
import { FacultyDashboardPage } from './pages/FacultyDashboardPage'
import { IssueSolutionPage } from './pages/IssueSolutionPage'
import { LabTechnicianDashboardPage } from './pages/LabTechnicianDashboardPage'
import { SettingsPage } from './pages/SettingsPage'
import { ShellSectionPage } from './pages/ShellSectionPage'
import { SuperAdminDashboardPage } from './pages/SuperAdminDashboardPage'
import { SystemStatusPage } from './pages/SystemStatusPage'
import { UserManagementPage } from './pages/UserManagementPage'
import type { NavItem, RoleConfig } from './types/navigation'

function renderRolePage(role: RoleConfig, item: NavItem): ReactElement {
  switch (item.id) {
    case 'dashboard':
      if (role.id === 'super-admin') return <SuperAdminDashboardPage />
      if (role.id === 'lab-technician') return <LabTechnicianDashboardPage />
      return <FacultyDashboardPage />
    case 'system-status':
      return <SystemStatusPage roleId={role.id} />
    case 'issue-solution':
      return <IssueSolutionPage roleId={role.id} />
    case 'audit-logs':
      if (role.id !== 'faculty') return <AuditLogsPage roleId={role.id} />
      break
    case 'settings':
      if (role.id !== 'faculty') return <SettingsPage roleId={role.id} />
      break
    case 'user-management':
      if (role.id === 'super-admin') return <UserManagementPage />
      break
  }

  return <ShellSectionPage role={role} item={item} />
}

function App() {
  return (
    <LabDataProvider>
      <AppShell>
        <Routes>
          <Route path="/" element={<Navigate to="/super-admin" replace />} />
          {ROLE_CONFIGS.flatMap((role) =>
            role.navItems.map((item) => (
              <Route
                key={`${role.id}-${item.id}`}
                path={buildNavPath(role, item)}
                element={renderRolePage(role, item)}
              />
            )),
          )}
          <Route path="*" element={<Navigate to="/super-admin" replace />} />
        </Routes>
      </AppShell>
    </LabDataProvider>
  )
}

export default App
