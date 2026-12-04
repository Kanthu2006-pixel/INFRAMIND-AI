import { useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { buildNavPath } from '../../config/navigation'
import type { RoleConfig } from '../../types/navigation'
import {
  BrandMarkIcon,
  NavIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  XIcon,
} from '../icons/NavIcons'

interface SidebarProps {
  role: RoleConfig
  isCollapsed: boolean
  isMobileOpen: boolean
  onToggleCollapse: () => void
  onCloseMobile: () => void
}

export function Sidebar({
  role,
  isCollapsed,
  isMobileOpen,
  onToggleCollapse,
  onCloseMobile,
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
    <div className="flex h-full flex-col bg-white">
      {/* Brand header */}
      <div
        className={`flex min-h-[var(--header-h)] shrink-0 items-center border-b border-slate-200 ${
          collapsed ? 'justify-center px-3' : 'justify-between px-4'
        }`}
      >
        <NavLink
          to={role.basePath}
          onClick={mobile ? onCloseMobile : undefined}
          title="Campus-Lab-AI"
          className="flex min-w-0 items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
            <BrandMarkIcon className="h-4.5 w-4.5" />
          </span>
          {!collapsed ? (
            <span className="min-w-0">
              <span className="block truncate text-[length:var(--font-sm)] font-semibold tracking-tight text-slate-900">
                Campus-Lab-AI
              </span>
              <span className="block truncate text-[length:var(--font-2xs)] font-medium text-slate-500">
                Lab Monitoring
              </span>
            </span>
          ) : null}
        </NavLink>

        {mobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <XIcon className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Active role context indicator */}
      {!collapsed ? (
        <div className="border-b border-slate-100 px-4 py-3">
          <p className="text-[length:var(--font-2xs)] font-medium uppercase tracking-wider text-slate-400">
            Active Role
          </p>
          <p className="mt-0.5 truncate text-[length:var(--font-sm)] font-semibold text-slate-800">
            {role.label}
          </p>
        </div>
      ) : (
        <div
          className="flex justify-center border-b border-slate-100 py-3"
          title={`Active Role: ${role.label}`}
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-100 text-[length:var(--font-2xs)] font-semibold text-slate-700">
            {role.shortLabel.slice(0, 2).toUpperCase()}
          </span>
        </div>
      )}

      {/* Role-specific navigation */}
      <nav
        aria-label={`${role.label} navigation`}
        className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3.5"
      >
        {!collapsed ? (
          <p className="mb-2 px-2.5 text-[length:var(--font-2xs)] font-medium uppercase tracking-wider text-slate-400">
            Navigation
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
                  'group relative flex min-h-[var(--control-h)] items-center rounded-lg text-[length:var(--font-sm)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600',
                  collapsed ? 'justify-center px-2 py-2' : 'gap-3 px-3 py-2',
                  isActive
                    ? 'bg-blue-50 font-medium text-blue-700 ring-1 ring-inset ring-blue-200/80'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                ].join(' ')
              }
            >
              {({ isActive }) => (
                <>
                  <NavIcon
                    name={item.icon}
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                  />
                  {!collapsed ? <span className="truncate">{item.label}</span> : null}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* Desktop/tablet collapse control */}
      {!mobile ? (
        <div className="border-t border-slate-200 p-2.5">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`flex w-full items-center rounded-lg py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              collapsed ? 'justify-center px-2' : 'gap-2.5 px-3'
            }`}
          >
            {collapsed ? (
              <PanelLeftOpenIcon className="h-4 w-4 shrink-0 text-slate-500" />
            ) : (
              <>
                <PanelLeftCloseIcon className="h-4 w-4 shrink-0 text-slate-500" />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>
        </div>
      ) : null}
    </div>
  )

  return (
    <>
      {/* Desktop & tablet persistent sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-slate-200 bg-white md:flex md:flex-col md:sticky md:top-0 md:h-screen ${
          isCollapsed ? 'md:w-[var(--sidebar-collapsed-w)]' : 'md:w-[var(--sidebar-w)]'
        }`}
      >
        {renderSidebarContent(isCollapsed, false)}
      </aside>

      {/* Mobile off-canvas drawer */}
      {isMobileOpen ? (
        <div className="fixed inset-0 z-40 flex md:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-xl">
            {renderSidebarContent(false, true)}
          </aside>
        </div>
      ) : null}
    </>
  )
}
