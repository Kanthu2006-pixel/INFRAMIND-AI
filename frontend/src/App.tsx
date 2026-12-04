import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { ROLE_CONFIGS, buildNavPath } from './config/navigation'
import { ShellSectionPage } from './pages/ShellSectionPage'

function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Navigate to="/super-admin" replace />} />
        {ROLE_CONFIGS.flatMap((role) =>
          role.navItems.map((item) => (
            <Route
              key={`${role.id}-${item.id}`}
              path={buildNavPath(role, item)}
              element={<ShellSectionPage role={role} item={item} />}
            />
          )),
        )}
        <Route path="*" element={<Navigate to="/super-admin" replace />} />
      </Routes>
    </AppShell>
  )
}

export default App
