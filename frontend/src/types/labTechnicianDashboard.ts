export type TechIssuePriority = 'high' | 'medium' | 'low'

export type TechIssueStatus = 'pending' | 'in-progress' | 'resolved'

export type ComputerRuntimeStatus = 'online' | 'offline' | 'maintenance'

export type ApprovalState = 'approved' | 'pending-approval' | 'demo-only'

export type TechActivityCategory =
  | 'issue-assigned'
  | 'investigation-started'
  | 'solution-suggested'
  | 'approval-received'
  | 'issue-resolved'

export interface AssignedIssueRecord {
  id: string
  computerId: string
  laboratory: string
  description: string
  priority: TechIssuePriority
  status: TechIssueStatus
  reportedAt: string
  diagnosticNote: string
}

export interface LabComputerRecord {
  computerId: string
  laboratory: string
  computerStatus: ComputerRuntimeStatus
  issueStatus: string
}

export interface GroupedLabComputers {
  laboratory: string
  location: string
  computers: readonly LabComputerRecord[]
}

export interface TroubleshootingCase {
  id: string
  computerId: string
  laboratory: string
  problemDescription: string
  diagnosticFindings: string
  suggestedSolution: string
  approvalStatus: ApprovalState
  approvalLabel: string
  resolutionProgress: string
}

export interface TechActivityEvent {
  id: string
  category: TechActivityCategory
  title: string
  detail: string
  timestamp: string
}

export interface LabTechnicianSnapshot {
  snapshotLabel: string
  assignedIssues: readonly AssignedIssueRecord[]
  groupedComputers: readonly GroupedLabComputers[]
  troubleshootingCases: readonly TroubleshootingCase[]
  recentActivity: readonly TechActivityEvent[]
}
