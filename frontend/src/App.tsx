import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { ROLE_CONFIGS, buildNavPath } from './config/navigation'
import { LabTechnicianDashboardPage } from './pages/LabTechnicianDashboardPage'
import { ShellSectionPage } from './pages/ShellSectionPage'
import { SuperAdminDashboardPage } from './pages/SuperAdminDashboardPage'

function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Navigate to="/super-admin" replace />} />
        {ROLE_CONFIGS.flatMap((role) =>
          role.navItems.map((item) => {
            const path = buildNavPath(role, item)
            let element = <ShellSectionPage role={role} item={item} />

            if (role.id === 'super-admin' && item.id === 'dashboard') {
              element = <SuperAdminDashboardPage />
            } else if (role.id === 'lab-technician' && item.id === 'dashboard') {
              element = <LabTechnicianDashboardPage />
            }

            return (
              <Route
                key={`${role.id}-${item.id}`}
                path={path}
                element={element}
              />
            )
          }),
        )}
        <Route path="*" element={<Navigate to="/super-admin" replace />} />
      </Routes>
    </AppShell>
  )
}

export default App
