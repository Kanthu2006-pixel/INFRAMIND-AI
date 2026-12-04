export type ApprovedRole = 'Super Admin' | 'Lab Technician' | 'Faculty'

export type ComputerStatus = 'online' | 'offline' | 'maintenance'

export type IssuePriority = 'low' | 'medium' | 'high'

export type IssueStatus =
  | 'open'
  | 'assigned'
  | 'in_progress'
  | 'awaiting_approval'
  | 'resolved'

export type IssueCategory = 'hardware' | 'network' | 'software' | 'peripherals'

export type DiagnosticConfidence = 'high' | 'moderate' | 'insufficient'

export type RepairApprovalStatus = 'pending' | 'approved' | 'rejected'

export type AuditEventType =
  | 'issue_reported'
  | 'issue_assigned'
  | 'issue_status_updated'
  | 'diagnostic_evaluated'
  | 'repair_requested'
  | 'repair_approved'
  | 'repair_rejected'
  | 'computer_status_updated'
  | 'user_created'
  | 'user_updated'
  | 'settings_updated'

export interface LaboratoryRecord {
  id: string
  name: string
  code: string
  location: string
  capacity: number
}

export interface SimulatedTelemetry {
  cpuUsagePercent: number | null
  memoryUsagePercent: number | null
  diskUsagePercent: number | null
  networkStatus: 'connected' | 'disconnected' | 'degraded'
  lastHeartbeatLabel: string
  isSimulated: true
}

export interface ComputerRecord {
  id: string
  hostname: string
  labId: string
  labName: string
  seatLabel: string
  osVersion: string
  ipAddress: string
  status: ComputerStatus
  telemetry: SimulatedTelemetry
}

export interface DiagnosticReport {
  evaluatedAt: string
  confidence: DiagnosticConfidence
  evidence: readonly string[]
  suggestedSteps: readonly string[]
  summary: string
  requiresHardwareInspection: boolean
  insufficientEvidenceReason?: string
  isAdvisoryOnly: true
}

export interface RepairApprovalRequest {
  id: string
  issueId: string
  computerId: string
  requestedByRole: 'Lab Technician'
  requestedByName: string
  requestedAt: string
  proposedAction: string
  estimatedImpact: string
  status: RepairApprovalStatus
  reviewedByRole?: 'Super Admin'
  reviewedByName?: string
  reviewedAt?: string
  reviewNote?: string
}

export interface IssueRecord {
  id: string
  computerId: string
  labId: string
  labName: string
  title: string
  description: string
  category: IssueCategory
  priority: IssuePriority
  status: IssueStatus
  reportedByRole: ApprovedRole
  reportedByName: string
  assignedToName: string | null
  reportedAt: string
  updatedAt: string
  diagnostic: DiagnosticReport | null
  repairRequest: RepairApprovalRequest | null
}

export interface StaffUserRecord {
  id: string
  name: string
  email: string
  role: ApprovedRole
  department: string
  isActive: boolean
  createdAt: string
}

export interface AuditLogRecord {
  id: string
  timestamp: string
  eventType: AuditEventType
  actorRole: ApprovedRole | 'System Demo'
  actorName: string
  targetType: 'issue' | 'computer' | 'repair_request' | 'user' | 'settings'
  targetId: string
  summary: string
}

export interface PrototypeSettings {
  simulatedPollingIntervalSeconds: number
  offlineAlertThresholdCount: number
  highSeverityBannerEnabled: boolean
  requireSuperAdminApprovalForRepairs: true
  compactTablesByDefault: boolean
  updatedAt: string
}

export interface CreateIssuePayload {
  computerId: string
  title: string
  description: string
  category: IssueCategory
  priority: IssuePriority
  reportedByRole: ApprovedRole
  reportedByName: string
}

export interface SubmitRepairRequestPayload {
  issueId: string
  proposedAction: string
  estimatedImpact: string
  requestedByName: string
}

export interface RepairDecisionPayload {
  requestId: string
  decision: 'approved' | 'rejected'
  reviewNote: string
  reviewedByName: string
}

export interface CreateUserPayload {
  name: string
  email: string
  role: ApprovedRole
  department: string
}

export interface WorkspaceDataset {
  labs: readonly LaboratoryRecord[]
  computers: readonly ComputerRecord[]
  issues: readonly IssueRecord[]
  users: readonly StaffUserRecord[]
  auditLogs: readonly AuditLogRecord[]
  settings: PrototypeSettings
}
