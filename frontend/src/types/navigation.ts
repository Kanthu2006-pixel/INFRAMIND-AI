export type RoleId = 'super-admin' | 'lab-technician' | 'faculty'

export type NavIconName =
  | 'dashboard'
  | 'lab-systems'
  | 'system-status'
  | 'issue-solution'
  | 'audit-logs'
  | 'settings'
  | 'user-management'

export interface NavItem {
  id: string
  label: string
  /** Relative segment under the role base path; empty string represents the role index (Dashboard). */
  segment: string
  icon: NavIconName
  description: string
}

export interface RoleConfig {
  id: RoleId
  label: string
  shortLabel: string
  basePath: `/${RoleId}`
  description: string
  navItems: readonly NavItem[]
}
