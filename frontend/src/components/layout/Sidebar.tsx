import { useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { buildNavPath } from '../../config/navigation'
import type { RoleConfig } from '../../types/navigation'
import { BrandLogo } from '../branding/BrandLogo'
import { LogOutIcon } from '../icons/DashboardIcons'
import {
  NavIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  UserCircleIcon,
  XIcon,
} from '../icons/NavIcons'

interface SidebarProps {
  role: RoleConfig
  displayName: string
  assignedLabLabel?: string
  isCollapsed: boolean
  isMobileOpen: boolean
  onToggleCollapse: () => void
  onCloseMobile: () => void
  onLogout: () => void
}

export function Sidebar({
  role,
  displayName,
  assignedLabLabel,
  isCollapsed,
  isMobileOpen,
  onToggleCollapse,
  onCloseMobile,
  onLogout,
}: SidebarProps) {
  useEffect(() => {
    if (!isMobileOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onCloseMobile()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isMobileOpen, onCloseMobile])

  const renderSidebarContent = (collapsed: boolean, mobile: boolean) => (
    <div className="flex h-full flex-col bg-[#123F68] text-white">
      {/* Brand header */}
      <div
        className={`flex min-h-[var(--header-h)] shrink-0 items-center border-b border-white/10 ${
          collapsed ? 'justify-center px-3' : 'justify-between px-4'
        }`}
      >
        <NavLink
          to={role.basePath}
          onClick={mobile ? onCloseMobile : undefined}
          title="INFRAMIND AI — Detect · Diagnose · Resolve"
          className="flex min-w-0 items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9EAA]"
        >
          <BrandLogo compact={collapsed} theme="dark" />
        </NavLink>

        {mobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/75 hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9EAA]"
          >
            <XIcon className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Role-specific navigation */}
      <nav
        aria-label={`${role.label} navigation`}
        className="flex-1 space-y-1 overflow-y-auto px-2.5 py-4"
      >
        {!collapsed ? (
          <p className="mb-2 px-2.5 text-[length:var(--font-2xs)] font-semibold uppercase tracking-wider text-slate-300/80">
            {role.label} Menu
          </p>
        ) : null}

        {role.navItems.map((item) => {
          const targetPath = buildNavPath(role, item)
          return (
            <NavLink
              key={item.id}
              to={targetPath}
              end={item.segment === ''}
              onClick={mobile ? onCloseMobile : undefined}
              title={collapsed ? item.label : undefined}
              aria-label={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                [
                  'group relative flex min-h-[var(--control-h)] items-center rounded-lg text-[length:var(--font-sm)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white',
                  collapsed ? 'justify-center px-2 py-2' : 'gap-3 px-3 py-2',
                  isActive
                    ? 'bg-[#0D9EAA] font-semibold text-white shadow-xs'
                    : 'text-white/85 hover:bg-white/10 hover:text-white',
                ].join(' ')
              }
            >
              {({ isActive }) => (
                <>
                  <NavIcon
                    name={item.icon}
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-white/80 group-hover:text-white'
                    }`}
                  />
                  {!collapsed ? <span className="truncate">{item.label}</span> : null}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* Bottom user role & logout area */}
      <div className="border-t border-white/10 p-2.5 space-y-2">
        {!collapsed ? (
          <div className="flex items-center gap-2.5 rounded-lg bg-white/8 px-3 py-2">
            <UserCircleIcon className="h-5 w-5 shrink-0 text-[#0D9EAA]" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[length:var(--font-xs)] font-semibold text-white">
                {displayName}
              </p>
              <p className="truncate text-[length:var(--font-2xs)] text-slate-300">
                {role.label}
              </p>
              {assignedLabLabel ? (
                <p
                  className="mt-0.5 truncate text-[10px] font-medium text-[#7AE8F2]"
                  title={`Assigned Laboratory: ${assignedLabLabel}`}
                >
                  Lab: {assignedLabLabel}
                </p>
              ) : null}
            </div>
          </div>
        ) : (
          <div
            className="flex justify-center py-1"
            title={
              assignedLabLabel
                ? `${displayName} (${role.label} · ${assignedLabLabel})`
                : `${displayName} (${role.label})`
            }
          >
            <UserCircleIcon className="h-5 w-5 text-[#0D9EAA]" />
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            if (mobile) onCloseMobile()
            onLogout()
          }}
          title="Sign out"
          aria-label="Logout"
          className={`flex min-h-[var(--control-h-sm)] w-full cursor-pointer items-center rounded-lg text-[length:var(--font-xs)] font-medium text-white/85 hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9EAA] ${
            collapsed ? 'justify-center px-2' : 'gap-2.5 px-3'
          }`}
        >
          <LogOutIcon className="h-4 w-4 shrink-0" />
          {!collapsed ? <span>Logout</span> : null}
        </button>

        {!mobile ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`flex min-h-[var(--control-h-sm)] w-full cursor-pointer items-center rounded-lg text-[length:var(--font-xs)] font-medium text-slate-300 hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9EAA] ${
              collapsed ? 'justify-center px-2' : 'gap-2.5 px-3'
            }`}
          >
            {collapsed ? (
              <PanelLeftOpenIcon className="h-4 w-4 shrink-0" />
            ) : (
              <>
                <PanelLeftCloseIcon className="h-4 w-4 shrink-0" />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>
        ) : null}
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop & tablet persistent navy sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[#0E3355] bg-[#123F68] md:flex md:flex-col md:sticky md:top-0 md:h-screen ${
          isCollapsed ? 'md:w-[var(--sidebar-collapsed-w)]' : 'md:w-[var(--sidebar-w)]'
        }`}
      >
        {renderSidebarContent(isCollapsed, false)}
      </aside>

      {/* Mobile off-canvas drawer */}
      {isMobileOpen ? (
        <div
          className="fixed inset-0 z-40 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#123F68]/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 flex w-72 max-w-[85vw] flex-col bg-[#123F68] shadow-xl">
            {renderSidebarContent(false, true)}
          </aside>
        </div>
      ) : null}
    </>
  )
}
