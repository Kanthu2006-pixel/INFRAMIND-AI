import { ROLE_CONFIGS, buildNavPath } from '../../config/navigation'
import type { NavItem, RoleConfig, RoleId } from '../../types/navigation'
import { BellIcon, ChevronRightIcon, MenuIcon, UserCircleIcon } from '../icons/NavIcons'

interface HeaderProps {
  role: RoleConfig
  activeItem: NavItem
  onOpenMobileMenu: () => void
  onSwitchRole: (targetPath: string) => void
}

export function Header({
  role,
  activeItem,
  onOpenMobileMenu,
  onSwitchRole,
}: HeaderProps) {
  const handleRoleChange = (nextRoleId: RoleId) => {
    const nextRole = ROLE_CONFIGS.find((item) => item.id === nextRoleId)
    if (!nextRole) return

    const matchingSegment = nextRole.navItems.find(
      (item) => item.segment === activeItem.segment,
    )
    const targetPath = matchingSegment
      ? buildNavPath(nextRole, matchingSegment)
      : nextRole.basePath

    onSwitchRole(targetPath)
  }

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-2 px-4 py-2.5 sm:gap-4 sm:px-6 lg:px-8">
        {/* Left: mobile menu trigger, breadcrumb, and current page title */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:h-9 sm:w-9 md:hidden"
          >
            <MenuIcon className="h-4 w-4" />
          </button>

          <div className="min-w-0 flex-1">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-slate-500">
              <span className="hidden whitespace-nowrap lg:inline">Campus-Lab-AI</span>
              <ChevronRightIcon className="hidden h-3.5 w-3.5 shrink-0 text-slate-400 lg:inline" />
              <span className="truncate whitespace-nowrap font-medium text-slate-600">{role.label}</span>
              <ChevronRightIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate whitespace-nowrap text-slate-500">{activeItem.label}</span>
            </nav>
            <h1 className="truncate text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
              {activeItem.label}
            </h1>
          </div>
        </div>

        {/* Right: prototype role switcher + reserved notifications and profile controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 sm:px-2.5 sm:py-1.5">
            <label
              htmlFor="prototype-role-select"
              className="hidden whitespace-nowrap text-xs font-medium text-slate-500 lg:inline"
              title="Prototype convenience only; does not enforce authentication or access control"
            >
              Prototype role
            </label>
            <select
              id="prototype-role-select"
              aria-label="Prototype role switcher"
              title="Prototype role switcher (no authentication)"
              value={role.id}
              onChange={(event) => handleRoleChange(event.target.value as RoleId)}
              className="max-w-[116px] cursor-pointer truncate bg-transparent text-xs font-medium text-slate-800 focus:outline-none sm:max-w-none"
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
            aria-label="Notifications (planned)"
            title="Notifications — reserved for a later phase"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:h-9 sm:w-9"
          >
            <BellIcon className="h-4 w-4" />
          </button>

          <div
            className="flex h-8 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 text-slate-700 sm:h-9 sm:px-2.5"
            title="Profile controls — authentication and user accounts belong to a later phase"
          >
            <UserCircleIcon className="h-4 w-4 shrink-0 text-slate-500" />
            <span className="hidden whitespace-nowrap text-xs font-medium sm:inline">Staff Preview</span>
          </div>
        </div>
      </div>
    </header>
  )
}
