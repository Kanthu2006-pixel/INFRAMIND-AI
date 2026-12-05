export type ApprovedRole = 'Super Admin' | 'Lab Technician' | 'Faculty'

export type ComputerStatus = 'online' | 'offline' | 'maintenance'

export type IssuePriority = 'low' | 'medium' | 'high'

export type IssueStatus =
  | 'open'
  | 'assigned'
  | 'in_progress'
  | 'awaiting_approval'
  | 'resolved'

/**
 * Primary application issue categorization required across diagnostics and approvals.
 */
export type IssueCategory = 'hardware' | 'software'

export type DiagnosticConfidence = 'high' | 'moderate' | 'insufficient'

/**
 * Honest prototype diagnostic execution and approval states.
 */
export type DiagnosticProcessingState =
  | 'Queued'
  | 'Running'
  | 'Completed'
  | 'Failed'
  | 'Unavailable'
  | 'Pending Approval'
  | 'Executing'
  | 'Verified'

export type RepairApprovalStatus = 'pending' | 'approved' | 'rejected'

export type ApprovalAuthorityRule = 'super_admin_only' | 'technician_or_faculty'

export type AuditEventType =
  | 'issue_reported'
  | 'issue_assigned'
  | 'issue_status_updated'
  | 'diagnostic_evaluated'
  | 'diagnostic_state_updated'
  | 'repair_requested'
  | 'repair_approved'
  | 'repair_rejected'
  | 'computer_registered'
  | 'computers_bulk_imported'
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
  osName: string
  osVersion: string
  processor: string
  ram: string
  storage: string
  additionalSpecs: string
  ipAddress: string
  status: ComputerStatus
  registeredAt: string
  registeredByName: string
  registrationSource: 'seed' | 'manual' | 'csv'
  telemetry: SimulatedTelemetry
}

export interface LabImportRecord {
  id: string
  labId: string
  labName: string
  source: 'seed' | 'manual' | 'csv'
  fileName?: string
  importedByName: string
  importedAt: string
  totalRows: number
  successCount: number
  failedCount: number
  notes: string
}

export interface DiagnosticReport {
  evaluatedAt: string
  confidence: DiagnosticConfidence
  processingState: DiagnosticProcessingState
  suggestedCause: string
  approvalRequirement: string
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
  issueCategory: IssueCategory
  approvalAuthority: ApprovalAuthorityRule
  requestedByRole: ApprovedRole
  requestedByName: string
  requestedAt: string
  proposedAction: string
  estimatedImpact: string
  status: RepairApprovalStatus
  reviewedByRole?: ApprovedRole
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
  /** Exactly one assigned laboratory ID for Lab Technicians; omitted for Super Admin and Faculty. */
  assignedLabId?: string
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

export type NotificationKind =
  | 'issue_reported'
  | 'ai_diagnosis'
  | 'approval_requested'
  | 'approval_decision'

export interface AppNotification {
  id: string
  kind: NotificationKind
  /** Prevents duplicate notifications for the same event & recipient. */
  eventKey: string
  recipientRole: ApprovedRole
  /** Assigned technician name for targeted lab routing, or role audience label. */
  recipientName: string
  labId: string
  labName: string
  issueId: string
  computerId: string
  computerHostname: string
  issueCategory: IssueCategory
  problemSummary: string
  priority: IssuePriority
  reporterName: string
  reporterRole: ApprovedRole
  reportedAt: string
  diagnosticState?: DiagnosticProcessingState
  diagnosticResult?: string
  suggestedCause?: string
  suggestedSolution?: string
  approvalRequirement?: string
  approvalStatus?: RepairApprovalStatus
  approvalDecisionBy?: string
  createdAt: string
  isRead: boolean
  /** Email delivery (Gmail) is pending backend/email-service integration. */
  emailDeliveryStatus: 'pending_backend_integration'
}

export interface PrototypeSettings {
  simulatedPollingIntervalSeconds: number
  offlineAlertThresholdCount: number
  highSeverityBannerEnabled: boolean
  requireSuperAdminApprovalForRepairs: true
  compactTablesByDefault: boolean
  /** Backend email / Gmail notification transport is not active in frontend-only mode. */
  gmailIntegrationStatus: 'pending_backend_integration'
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

export interface RegisterComputerPayload {
  id: string
  hostname: string
  labId: string
  ipAddress: string
  osName: string
  osVersion: string
  processor: string
  ram: string
  storage: string
  additionalSpecs: string
  seatLabel?: string
  status: ComputerStatus
  actorLabId: string
  actorName: string
}

export interface BulkImportComputersPayload {
  labId: string
  actorLabId: string
  actorName: string
  fileName: string
  totalRows: number
  failedCount: number
  computers: readonly Omit<
    RegisterComputerPayload,
    'labId' | 'actorLabId' | 'actorName'
  >[]
}

export interface SubmitRepairRequestPayload {
  issueId: string
  proposedAction: string
  estimatedImpact: string
  requestedByRole: ApprovedRole
  requestedByName: string
}

export interface RepairDecisionPayload {
  requestId: string
  decision: 'approved' | 'rejected'
  reviewNote: string
  actorRole: ApprovedRole
  reviewedByName: string
}

export interface CreateUserPayload {
  name: string
  email: string
  role: ApprovedRole
  department: string
  assignedLabId?: string
}

export interface WorkspaceDataset {
  labs: readonly LaboratoryRecord[]
  computers: readonly ComputerRecord[]
  importHistory: readonly LabImportRecord[]
  issues: readonly IssueRecord[]
  users: readonly StaffUserRecord[]
  auditLogs: readonly AuditLogRecord[]
  notifications: readonly AppNotification[]
  settings: PrototypeSettings
}
