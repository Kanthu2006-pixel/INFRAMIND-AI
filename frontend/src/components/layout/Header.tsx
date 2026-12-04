import { useState } from 'react'
import { ROLE_CONFIGS, buildNavPath } from '../../config/navigation'
import type { NavItem, RoleConfig, RoleId } from '../../types/navigation'
import { CalendarIcon } from '../icons/DashboardIcons'
import { BellIcon, ChevronRightIcon, MenuIcon, UserCircleIcon } from '../icons/NavIcons'

interface HeaderProps {
  role: RoleConfig
  activeItem: NavItem
  displayName: string
  onOpenMobileMenu: () => void
  onSwitchRole: (roleId: RoleId, targetPath: string) => void
}

function formatHeaderDate(date: Date): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date)
  } catch {
    return date.toDateString()
  }
}

export function Header({
  role,
  activeItem,
  displayName,
  onOpenMobileMenu,
  onSwitchRole,
}: HeaderProps) {
  const [today] = useState(() => new Date())

  const handleRoleChange = (nextRoleId: RoleId) => {
    const nextRole = ROLE_CONFIGS.find((item) => item.id === nextRoleId)
    if (!nextRole) return

    const matchingSegment = nextRole.navItems.find(
      (item) => item.segment === activeItem.segment,
    )
    const targetPath = matchingSegment
      ? buildNavPath(nextRole, matchingSegment)
      : nextRole.basePath

    onSwitchRole(nextRoleId, targetPath)
  }

  return (
    <header className="sticky top-0 z-20 border-b border-[#E2EAF3] bg-white">
      <div className="ui-container flex min-h-[var(--header-h)] items-center justify-between gap-2 px-[var(--page-pad-x)] py-2 sm:gap-4">
        {/* Left: mobile menu trigger, breadcrumb, and current page title */}
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-[var(--control-h)] w-[var(--control-h)] shrink-0 items-center justify-center rounded-lg border border-[#E2EAF3] bg-white text-[#183153] hover:bg-[#F3F7FC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9EAA] md:hidden"
          >
            <MenuIcon className="h-4 w-4" />
          </button>

          <div className="min-w-0 flex-1">
            <nav
              aria-label="Breadcrumb"
              className="hidden items-center gap-1 text-[length:var(--font-xs)] text-[#64748B] sm:flex"
            >
              <span className="hidden whitespace-nowrap font-medium text-[#123F68] lg:inline">
                INFRAMIND AI
              </span>
              <ChevronRightIcon className="hidden h-3.5 w-3.5 shrink-0 text-[#64748B] lg:inline" />
              <span className="truncate whitespace-nowrap font-medium text-[#183153]">
                {role.label}
              </span>
              <ChevronRightIcon className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
              <span className="truncate whitespace-nowrap text-[#64748B]">
                {activeItem.label}
              </span>
            </nav>
            <h1 className="truncate text-[length:var(--font-lg)] font-semibold leading-snug tracking-tight text-[#183153]">
              {activeItem.label}
            </h1>
          </div>
        </div>

        {/* Right: compact date, prototype role switcher, notifications, profile */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <span className="hidden h-[var(--control-h)] items-center gap-1.5 rounded-lg border border-[#E2EAF3] bg-[#F3F7FC] px-2.5 text-[length:var(--font-xs)] font-medium text-[#183153] lg:inline-flex">
            <CalendarIcon className="h-3.5 w-3.5 text-[#0D9EAA]" />
            <span>{formatHeaderDate(today)}</span>
          </span>

          <div className="flex min-h-[var(--control-h-sm)] items-center gap-1.5 rounded-lg border border-[#E2EAF3] bg-[#F3F7FC] px-2 py-1 sm:min-h-[var(--control-h)] sm:px-2.5">
            <label
              htmlFor="prototype-role-select"
              className="hidden whitespace-nowrap text-[length:var(--font-xs)] font-medium text-[#64748B] xl:inline"
              title="Prototype convenience only; does not enforce server-side access control"
            >
              Role
            </label>
            <select
              id="prototype-role-select"
              aria-label="Prototype role switcher"
              title="Prototype role switcher (demo only)"
              value={role.id}
              onChange={(event) => handleRoleChange(event.target.value as RoleId)}
              className="max-w-[7.25rem] cursor-pointer truncate bg-transparent text-[length:var(--font-xs)] font-semibold text-[#183153] focus:outline-none sm:max-w-none"
            >
              {ROLE_CONFIGS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            aria-label="Notifications (prototype)"
            title="Notifications — prototype placeholder"
            className="inline-flex h-[var(--control-h-sm)] w-[var(--control-h-sm)] items-center justify-center rounded-lg border border-[#E2EAF3] bg-white text-[#64748B] hover:bg-[#F3F7FC] hover:text-[#183153] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9EAA] sm:h-[var(--control-h)] sm:w-[var(--control-h)]"
          >
            <BellIcon className="h-4 w-4" />
          </button>

          <div
            className="hidden h-[var(--control-h)] items-center gap-2 rounded-lg border border-[#E2EAF3] bg-white px-2.5 text-[#183153] sm:flex"
            title={`${displayName} · ${role.label} (Prototype Session)`}
          >
            <UserCircleIcon className="h-4 w-4 shrink-0 text-[#0D9EAA]" />
            <span className="max-w-[8.5rem] truncate whitespace-nowrap text-[length:var(--font-xs)] font-medium">
              {displayName}
            </span>
          </div>
        </div>
      </div>
    </header>
  )
}
