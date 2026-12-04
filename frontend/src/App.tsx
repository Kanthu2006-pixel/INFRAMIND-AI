import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { ROLE_CONFIGS, buildNavPath } from './config/navigation'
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
            const isSuperAdminDashboard =
              role.id === 'super-admin' && item.id === 'dashboard'

            return (
              <Route
                key={`${role.id}-${item.id}`}
                path={path}
                element={
                  isSuperAdminDashboard ? (
                    <SuperAdminDashboardPage />
                  ) : (
                    <ShellSectionPage role={role} item={item} />
                  )
                }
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
