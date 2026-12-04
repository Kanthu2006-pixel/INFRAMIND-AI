import type { NavItem, RoleConfig, RoleId } from '../types/navigation'

export const ROLE_CONFIGS: readonly RoleConfig[] = [
  {
    id: 'super-admin',
    label: 'Super Admin',
    shortLabel: 'Super Admin',
    basePath: '/super-admin',
    description: 'Full campus laboratory administration, system oversight, and staff user governance.',
    navItems: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        segment: '',
        icon: 'dashboard',
        description: 'Administrative overview of campus laboratory operations and coordination status.',
      },
      {
        id: 'system-status',
        label: 'System Status',
        segment: 'system-status',
        icon: 'system-status',
        description: 'Laboratory computer availability, workstation health, and connectivity status.',
      },
      {
        id: 'issue-solution',
        label: 'Issue & Solution',
        segment: 'issue-solution',
        icon: 'issue-solution',
        description: 'Incident triage, repair coordination, and guided troubleshooting workflows.',
      },
      {
        id: 'audit-logs',
        label: 'Audit Logs',
        segment: 'audit-logs',
        icon: 'audit-logs',
        description: 'Chronological record of system events, administrative actions, and repair updates.',
      },
      {
        id: 'settings',
        label: 'Settings',
        segment: 'settings',
        icon: 'settings',
        description: 'System preferences, notification thresholds, and campus lab configuration.',
      },
      {
        id: 'user-management',
        label: 'User Management',
        segment: 'user-management',
        icon: 'user-management',
        description: 'Authorized staff accounts and role assignments for campus personnel.',
      },
    ],
  },
  {
    id: 'lab-technician',
    label: 'Lab Technician',
    shortLabel: 'Lab Tech',
    basePath: '/lab-technician',
    description: 'Laboratory workstation diagnostics, issue resolution, and maintenance operations.',
    navItems: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        segment: '',
        icon: 'dashboard',
        description: 'Operational summary of assigned laboratories and active maintenance tasks.',
      },
      {
        id: 'system-status',
        label: 'System Status',
        segment: 'system-status',
        icon: 'system-status',
        description: 'Workstation status across campus computer laboratories.',
      },
      {
        id: 'issue-solution',
        label: 'Issue & Solution',
        segment: 'issue-solution',
        icon: 'issue-solution',
        description: 'Hardware and software issue diagnostics, troubleshooting steps, and repairs.',
      },
      {
        id: 'audit-logs',
        label: 'Audit Logs',
        segment: 'audit-logs',
        icon: 'audit-logs',
        description: 'History of troubleshooting actions, status changes, and maintenance records.',
      },
      {
        id: 'settings',
        label: 'Settings',
        segment: 'settings',
        icon: 'settings',
        description: 'Technician workspace preferences and diagnostic display options.',
      },
    ],
  },
  {
    id: 'faculty',
    label: 'Faculty',
    shortLabel: 'Faculty',
    basePath: '/faculty',
    description: 'Classroom lab readiness overview, workstation status checks, and issue reporting.',
    navItems: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        segment: '',
        icon: 'dashboard',
        description: 'Quick readiness view for upcoming instructional laboratory sessions.',
      },
      {
        id: 'system-status',
        label: 'System Status',
        segment: 'system-status',
        icon: 'system-status',
        description: 'Current readiness and availability of laboratory workstations.',
      },
      {
        id: 'issue-solution',
        label: 'Issue & Solution',
        segment: 'issue-solution',
        icon: 'issue-solution',
        description: 'Report workstation issues and review known troubleshooting guidance.',
      },
    ],
  },
]

export const DEFAULT_ROLE_ID: RoleId = 'super-admin'

export function buildNavPath(role: RoleConfig, item: NavItem): string {
  return item.segment ? `${role.basePath}/${item.segment}` : role.basePath
}

export function getRoleFromPathname(pathname: string): RoleConfig {
  const matched = ROLE_CONFIGS.find(
    (role) => pathname === role.basePath || pathname.startsWith(`${role.basePath}/`),
  )
  return matched ?? ROLE_CONFIGS[0]
}

export function getActiveNavItem(role: RoleConfig, pathname: string): NavItem {
  const matched = role.navItems.find((item) => buildNavPath(role, item) === pathname)
  return matched ?? role.navItems[0]
}
