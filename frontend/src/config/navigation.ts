import type { NavItem, RoleConfig, RoleId } from '../types/navigation'

export const ROLE_CONFIGS: readonly RoleConfig[] = [
  {
    id: 'super-admin',
    label: 'Super Admin',
    shortLabel: 'Super Admin',
    basePath: '/super-admin',
    description: 'System oversight, laboratory monitoring, troubleshooting, and staff governance.',
    navItems: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        segment: '',
        icon: 'dashboard',
        description: 'Overview of campus laboratory systems, health, and recent activity.',
      },
      {
        id: 'system-status',
        label: 'System Status',
        segment: 'system-status',
        icon: 'system-status',
        description: 'Workstation inventory, simulated telemetry, and availability.',
      },
      {
        id: 'issue-solution',
        label: 'Issue & Solution',
        segment: 'issue-solution',
        icon: 'issue-solution',
        description: 'Reported issues, diagnostic evidence, software approvals, and physical inspections.',
      },
      {
        id: 'audit-logs',
        label: 'Audit Logs',
        segment: 'audit-logs',
        icon: 'audit-logs',
        description: 'Chronological audit trail of issues, approvals, and system changes.',
      },
      {
        id: 'settings',
        label: 'Settings',
        segment: 'settings',
        icon: 'settings',
        description: 'Prototype thresholds, safety policies, and display preferences.',
      },
      {
        id: 'user-management',
        label: 'User Management',
        segment: 'user-management',
        icon: 'user-management',
        description: 'Authorized staff accounts for Super Admin, Lab Technician, and Faculty.',
      },
    ],
  },
  {
    id: 'lab-technician',
    label: 'Lab Technician',
    shortLabel: 'Lab Tech',
    basePath: '/lab-technician',
    description: 'Assigned workstation issues, diagnostic inspection, and laboratory inventory.',
    navItems: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        segment: '',
        icon: 'dashboard',
        description: 'Operational summary of assigned issues, computer status, and approvals.',
      },
      {
        id: 'lab-systems',
        label: 'Lab Systems',
        segment: 'lab-systems',
        icon: 'lab-systems',
        description: 'Register and manage workstations in your assigned laboratory.',
      },
      {
        id: 'system-status',
        label: 'System Status',
        segment: 'system-status',
        icon: 'system-status',
        description: 'Laboratory workstation status and simulated telemetry inspection.',
      },
      {
        id: 'issue-solution',
        label: 'Issue & Solution',
        segment: 'issue-solution',
        icon: 'issue-solution',
        description: 'Issue diagnostics, physical inspections, and software decisions.',
      },
      {
        id: 'audit-logs',
        label: 'Audit Logs',
        segment: 'audit-logs',
        icon: 'audit-logs',
        description: 'History of troubleshooting actions, status changes, and approvals.',
      },
    ],
  },
  {
    id: 'faculty',
    label: 'Faculty',
    shortLabel: 'Faculty',
    basePath: '/faculty',
    description: 'Laboratory readiness overview, computer availability, and issue reporting.',
    navItems: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        segment: '',
        icon: 'dashboard',
        description: 'Classroom readiness summary and reported issue tracking.',
      },
      {
        id: 'system-status',
        label: 'System Status',
        segment: 'system-status',
        icon: 'system-status',
        description: 'Workstation availability across campus computer laboratories.',
      },
      {
        id: 'issue-solution',
        label: 'Issue & Solution',
        segment: 'issue-solution',
        icon: 'issue-solution',
        description: 'Report workstation problems and track resolution progress.',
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
