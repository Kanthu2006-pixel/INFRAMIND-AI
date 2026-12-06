import { useState, type ReactNode } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { getActiveNavItem, getRoleFromPathname } from '../../config/navigation'
import { useAuth } from '../../context/useAuth'
import { useLabData } from '../../context/useLabData'
import {
  findLaboratoryById,
  resolveTechnicianAssignedLabId,
} from '../../utils/technicianAssignment'
import { Header } from './Header'
import { Sidebar } from './Sidebar'

interface AppShellProps {
  children: ReactNode
}

const DEFAULT_DISPLAY_NAMES = {
  'super-admin': 'A. Sharma',
  'lab-technician': 'R. Nair',
  faculty: 'Faculty Member',
} as const

export function AppShell({ children }: AppShellProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const { session, logout } = useAuth()
  const { dataset } = useLabData()
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const currentRole = getRoleFromPathname(location.pathname)
  if (!session || session.isPrototypePreview || session.roleId !== currentRole.id) {
    return <Navigate to={`/login/${currentRole.id}`} replace />
  }
  const activeNavItem = getActiveNavItem(currentRole, location.pathname)

  const displayName =
    session && session.roleId === currentRole.id
      ? session.displayName
      : DEFAULT_DISPLAY_NAMES[currentRole.id]

  const assignedLabId =
    currentRole.id === 'lab-technician'
      ? resolveTechnicianAssignedLabId(
          session,
          displayName,
          dataset?.users ?? [],
          dataset?.labs ?? [],
        )
      : undefined
  const assignedLab = findLaboratoryById(assignedLabId, dataset?.labs ?? [])

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="min-h-screen bg-[#F3F7FC] text-[#183153] md:flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#0D9EAA] focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to content
      </a>

      <Sidebar
        role={currentRole}
        displayName={displayName}
        assignedLabLabel={
          assignedLab ? `${assignedLab.code} · ${assignedLab.name}` : undefined
        }
        isCollapsed={isSidebarCollapsed}
        isMobileOpen={isMobileMenuOpen}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          role={currentRole}
          activeItem={activeNavItem}
          displayName={displayName}
          assignedLabId={assignedLabId}
          assignedLabCode={assignedLab?.code}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onSwitchRole={(roleId) => {
            logout()
            navigate(`/login/${roleId}`)
          }}
        />

        <main id="main-content" className="flex-1">
          {children}
        </main>
      </div>
    </div>
  )
}
