export type ApprovedRole = 'Super Admin' | 'Lab Technician' | 'Faculty'

export type ComputerStatus = 'online' | 'offline' | 'maintenance'

export type IssuePriority = 'low' | 'medium' | 'high'

export type IssueStatus =
  | 'open'
  | 'assigned'
  | 'in_progress'
  | 'resolved'

/**
 * Primary application issue categorization required across diagnostics and approvals.
 */
export type IssueCategory = 'hardware' | 'software'

/**
 * Separates autonomously detected issues from supplementary manual user reports.
 */
export type IssueSource = 'AI_DETECTED' | 'USER_REPORTED'

export type DiagnosticConfidence = 'high' | 'moderate' | 'insufficient'

/**
 * Honest prototype diagnostic execution states.
 */
export type DiagnosticProcessingState =
  | 'Queued'
  | 'Running'
  | 'Completed'
  | 'Failed'
  | 'Unavailable'
  | 'Executing'
  | 'Verified'

export type SoftwareApprovalStatus = 'pending' | 'approved' | 'rejected'

export type PhysicalInspectionStatus =
  | 'Not Started'
  | 'Inspection Scheduled'
  | 'In Progress'
  | 'Physical Fault Confirmed'
  | 'Hardware Verified Physically'
  | 'Parts Replacement Needed'

export type ServiceHealthStatus = 'healthy' | 'degraded' | 'crashed'

export type AuditEventType =
  | 'monitoring_cycle_run'
  | 'ai_issue_detected'
  | 'issue_reported'
  | 'issue_assigned'
  | 'issue_status_updated'
  | 'issue_verified'
  | 'issue_verification_failed'
  | 'diagnostic_evaluated'
  | 'diagnostic_state_updated'
  | 'software_approved'
  | 'software_rejected'
  | 'physical_inspection_updated'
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
  serviceStatus: ServiceHealthStatus
  applicationFailureCount: number
  hardwareSensorWarning: string | null
  errorEventSummary: string | null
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
  registrationSource: 'seed' | 'manual' | 'xlsx'
  telemetry: SimulatedTelemetry
}

export interface LabImportRecord {
  id: string
  labId: string
  labName: string
  source: 'seed' | 'manual' | 'xlsx'
  fileName?: string
  importedByName: string
  importedAt: string
  totalRows: number
  successCount: number
  failedCount: number
  notes: string
}

export interface DetectionRunRecord {
  id: string
  runAt: string
  triggerSource: 'initial_baseline' | 'manual_scan' | 'demo_fault_simulation'
  actorName: string
  computersScanned: number
  abnormalitiesFound: number
  newIssuesCreated: number
  duplicatesSkipped: number
  status: 'Completed' | 'No New Faults'
  summary: string
}

export interface DiagnosticReport {
  evaluatedAt: string
  confidence: DiagnosticConfidence
  processingState: DiagnosticProcessingState
  suggestedCause: string
  suspectedFault?: string
  workflowSummary: string
  evidence: readonly string[]
  suggestedSteps: readonly string[]
  summary: string
  requiresHardwareInspection: boolean
  insufficientEvidenceReason?: string
  uncertaintyNote?: string
  isAdvisoryOnly: true
}

export interface SoftwareApprovalRecord {
  status: SoftwareApprovalStatus
  decidedByRole?: ApprovedRole
  decidedByName?: string
  decidedAt?: string
  decisionNote?: string
  nextActionLabel?: string
}

export interface PhysicalInspectionRecord {
  status: PhysicalInspectionStatus
  suspectedFault: string
  findings: string
  inspectedByRole?: ApprovedRole
  inspectedByName?: string
  updatedAt: string
  isSaved?: boolean
}

export interface IssueHistoryEntry {
  id: string
  timestamp: string
  actorRole: ApprovedRole | 'System Demo' | 'Monitoring Agent'
  actorName: string
  action: string
  details: string
}

export interface VerificationRecord {
  outcome: 'verified' | 'failed' | 'inconclusive'
  summary: string
  evidence: string
  verifiedByRole: ApprovedRole
  verifiedByName: string
  verifiedAt: string
}

export interface IssueRecord {
  id: string
  source: IssueSource
  detectionRuleId?: string
  observedCondition?: string
  detectedAt?: string
  computerId: string
  labId: string
  labName: string
  title: string
  description: string
  category: IssueCategory
  priority: IssuePriority
  status: IssueStatus
  reportedByRole: ApprovedRole | 'Monitoring Agent'
  reportedByName: string
  assignedToName: string | null
  reportedAt: string
  updatedAt: string
  diagnostic: DiagnosticReport | null
  /** Present only for Software Issues (all 3 roles have direct Approve/Reject authority). */
  softwareApproval: SoftwareApprovalRecord | null
  /** Present only for Hardware Issues (notification + physical inspection workflow). */
  physicalInspection: PhysicalInspectionRecord | null
  /** Recorded simulated software verification; at most one record per issue. */
  verification?: VerificationRecord | null
  history: readonly IssueHistoryEntry[]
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
  actorRole: ApprovedRole | 'System Demo' | 'Monitoring Agent'
  actorName: string
  targetType: 'issue' | 'computer' | 'user' | 'settings' | 'monitoring'
  targetId: string
  summary: string
}

export type NotificationKind =
  | 'ai_fault_detected'
  | 'issue_reported'
  | 'ai_diagnosis'
  | 'software_approval_decision'
  | 'hardware_inspection_updated'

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
  issueSource: IssueSource
  computerId: string
  computerHostname: string
  issueCategory: IssueCategory
  problemSummary: string
  priority: IssuePriority
  reporterName: string
  reporterRole: ApprovedRole | 'Monitoring Agent'
  reportedAt: string
  diagnosticState?: DiagnosticProcessingState
  diagnosticResult?: string
  suggestedCause?: string
  suggestedSolution?: string
  workflowSummary?: string
  softwareApprovalStatus?: SoftwareApprovalStatus
  decidedByLabel?: string
  physicalInspectionStatus?: PhysicalInspectionStatus
  createdAt: string
  isRead: boolean
  /** Email delivery status is returned by the backend SMTP adapter. */
  emailDeliveryStatus: 'pending_backend_integration' | 'disabled_not_configured' | 'sent' | 'failed'
}

export interface DetectionThresholds {
  cpuHighThresholdPercent: number
  ramCriticalThresholdPercent: number
  diskCriticalThresholdPercent: number
  appFailureCountThreshold: number
}

export interface PrototypeSettings {
  simulatedPollingIntervalSeconds: number
  offlineAlertThresholdCount: number
  highSeverityBannerEnabled: boolean
  commonIssueGroupWindowMinutes: number
  detectionThresholds: DetectionThresholds
  compactTablesByDefault: boolean
  /** Backend SMTP is disabled until server-side credentials are configured. */
  gmailIntegrationStatus: 'pending_backend_integration' | 'disabled_not_configured' | 'configured'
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

export interface SoftwareDecisionPayload {
  issueId: string
  decision: 'approved' | 'rejected'
  decisionNote: string
  actorRole: ApprovedRole
  decidedByName: string
}

export interface UpdatePhysicalInspectionPayload {
  issueId: string
  inspectionStatus: PhysicalInspectionStatus
  findings: string
  actorRole: ApprovedRole
  actorName: string
}

export interface CreateUserPayload {
  name: string
  email: string
  role: ApprovedRole
  department: string
  assignedLabId?: string
}

export type DemoSimulationPreset = 'software_fault' | 'hardware_fault' | 'common_software_outbreak'

export interface WorkspaceDataset {
  labs: readonly LaboratoryRecord[]
  computers: readonly ComputerRecord[]
  importHistory: readonly LabImportRecord[]
  detectionHistory: readonly DetectionRunRecord[]
  issues: readonly IssueRecord[]
  users: readonly StaffUserRecord[]
  auditLogs: readonly AuditLogRecord[]
  notifications: readonly AppNotification[]
  settings: PrototypeSettings
}
