export type IssueSeverity = 'high' | 'medium' | 'low'

export type IssueStatus = 'open' | 'in-progress' | 'investigating'

export type ActivityCategory =
  | 'computer-registered'
  | 'user-created'
  | 'issue-reported'
  | 'issue-updated'

export type ServiceHealthState = 'demo-active' | 'not-connected'

export interface LaboratorySummary {
  id: string
  name: string
  location: string
  totalComputers: number
  onlineComputers: number
  offlineComputers: number
  issueCount: number
}

export interface SystemHealthComponent {
  id: string
  name: string
  statusLabel: string
  state: ServiceHealthState
  detail: string
}

export interface LabIssueRecord {
  id: string
  computerId: string
  laboratory: string
  description: string
  severity: IssueSeverity
  status: IssueStatus
  reportedAt: string
}

export interface ActivityEvent {
  id: string
  category: ActivityCategory
  title: string
  detail: string
  actorRole: 'Super Admin' | 'Lab Technician' | 'Faculty' | 'System Demo'
  timestamp: string
}

export interface SuperAdminDashboardSnapshot {
  snapshotLabel: string
  laboratories: readonly LaboratorySummary[]
  systemHealth: readonly SystemHealthComponent[]
  recentIssues: readonly LabIssueRecord[]
  recentActivity: readonly ActivityEvent[]
}
