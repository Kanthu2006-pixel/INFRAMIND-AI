import type {
  AppNotification,
  ApprovedRole,
  ComputerRecord,
  DiagnosticReport,
  IssueCategory,
  IssueRecord,
  NotificationKind,
  RepairApprovalRequest,
  RepairApprovalStatus,
  StaffUserRecord,
} from '../types/labContract'
import type { RoleId } from '../types/navigation'

export interface EmailDeliveryResult {
  delivered: false
  status: 'pending_backend_integration'
  reason: string
}

/**
 * Clean interface for future backend email / Gmail delivery.
 * In this frontend-only prototype, email transport is inactive and never claims delivery.
 */
export interface EmailNotificationTransport {
  sendNotificationEmail(notification: AppNotification): Promise<EmailDeliveryResult>
}

export const prototypeEmailNotificationTransport: EmailNotificationTransport = {
  async sendNotificationEmail() {
    return {
      delivered: false,
      status: 'pending_backend_integration',
      reason:
        'Gmail notifications are pending backend and email-service integration; only in-app notifications are active.',
    }
  },
}

export function formatCategoryLabel(category: IssueCategory): string {
  return category === 'hardware' ? 'Hardware Issue' : 'Software Issue'
}

export function findAssignedTechniciansForLab(
  labId: string,
  users: readonly StaffUserRecord[],
): StaffUserRecord[] {
  return users.filter(
    (user) =>
      user.role === 'Lab Technician' &&
      user.isActive &&
      user.assignedLabId === labId,
  )
}

function nextNotificationId(): string {
  const random = Math.floor(100 + Math.random() * 900)
  return `NTF-${Date.now().toString().slice(-5)}${random}`
}

export function appendNotificationsWithoutDuplicates(
  existing: readonly AppNotification[],
  incoming: readonly AppNotification[],
): AppNotification[] {
  const seenKeys = new Set(existing.map((item) => item.eventKey))
  const accepted: AppNotification[] = []

  for (const note of incoming) {
    if (!seenKeys.has(note.eventKey)) {
      seenKeys.add(note.eventKey)
      accepted.push(note)
    }
  }

  return [...accepted, ...existing]
}

interface BaseNotificationArgs {
  kind: NotificationKind
  eventKey: string
  recipientRole: ApprovedRole
  recipientName: string
  issue: IssueRecord
  computer?: ComputerRecord
  createdAt: string
}

function createBaseNotification(args: BaseNotificationArgs): AppNotification {
  return {
    id: nextNotificationId(),
    kind: args.kind,
    eventKey: args.eventKey,
    recipientRole: args.recipientRole,
    recipientName: args.recipientName,
    labId: args.issue.labId,
    labName: args.issue.labName,
    issueId: args.issue.id,
    computerId: args.issue.computerId,
    computerHostname: args.computer?.hostname ?? `${args.issue.computerId.toLowerCase()}.campus.local`,
    issueCategory: args.issue.category,
    problemSummary: args.issue.title,
    priority: args.issue.priority,
    reporterName: args.issue.reportedByName,
    reporterRole: args.issue.reportedByRole,
    reportedAt: args.issue.reportedAt,
    createdAt: args.createdAt,
    isRead: false,
    emailDeliveryStatus: 'pending_backend_integration',
  }
}

export function buildIssueReportedNotifications(
  issue: IssueRecord,
  computer: ComputerRecord | undefined,
  users: readonly StaffUserRecord[],
  createdAt: string,
): AppNotification[] {
  const technicians = findAssignedTechniciansForLab(issue.labId, users)
  if (technicians.length === 0) {
    return []
  }

  return technicians.map((tech) =>
    createBaseNotification({
      kind: 'issue_reported',
      eventKey: `issue_reported:${issue.id}:${tech.id}`,
      recipientRole: 'Lab Technician',
      recipientName: tech.name,
      issue,
      computer,
      createdAt,
    }),
  )
}

export function buildAiDiagnosisNotifications(
  issue: IssueRecord,
  computer: ComputerRecord | undefined,
  diagnostic: DiagnosticReport,
  users: readonly StaffUserRecord[],
  createdAt: string,
): AppNotification[] {
  const technicians = findAssignedTechniciansForLab(issue.labId, users)
  if (technicians.length === 0) {
    return []
  }

  return technicians.map((tech) => ({
    ...createBaseNotification({
      kind: 'ai_diagnosis',
      eventKey: `ai_diagnosis:${issue.id}:${diagnostic.processingState}:${diagnostic.evaluatedAt}:${tech.id}`,
      recipientRole: 'Lab Technician',
      recipientName: tech.name,
      issue,
      computer,
      createdAt,
    }),
    diagnosticState: diagnostic.processingState,
    diagnosticResult: diagnostic.summary,
    suggestedCause: diagnostic.suggestedCause,
    suggestedSolution: diagnostic.suggestedSteps[0] ?? 'Inspect workstation logs locally.',
    approvalRequirement: diagnostic.approvalRequirement,
  }))
}

export function buildApprovalRequestedNotifications(
  issue: IssueRecord,
  computer: ComputerRecord | undefined,
  repairRequest: RepairApprovalRequest,
  users: readonly StaffUserRecord[],
  createdAt: string,
): AppNotification[] {
  const notifications: AppNotification[] = []

  if (issue.category === 'hardware') {
    notifications.push({
      ...createBaseNotification({
        kind: 'approval_requested',
        eventKey: `approval_requested:${repairRequest.id}:Super Admin`,
        recipientRole: 'Super Admin',
        recipientName: 'Super Admin',
        issue,
        computer,
        createdAt,
      }),
      approvalRequirement: 'Requires Super Admin approval (Hardware Issue).',
      approvalStatus: 'pending',
    })
    return notifications
  }

  // Software Issue: notify assigned Lab Technician(s) for the laboratory + Faculty role interface
  const technicians = findAssignedTechniciansForLab(issue.labId, users)
  for (const tech of technicians) {
    notifications.push({
      ...createBaseNotification({
        kind: 'approval_requested',
        eventKey: `approval_requested:${repairRequest.id}:Lab Technician:${tech.id}`,
        recipientRole: 'Lab Technician',
        recipientName: tech.name,
        issue,
        computer,
        createdAt,
      }),
      approvalRequirement: 'Lab Technician or Faculty approval required (Software Issue).',
      approvalStatus: 'pending',
    })
  }

  notifications.push({
    ...createBaseNotification({
      kind: 'approval_requested',
      eventKey: `approval_requested:${repairRequest.id}:Faculty`,
      recipientRole: 'Faculty',
      recipientName: 'Faculty',
      issue,
      computer,
      createdAt,
    }),
    approvalRequirement: 'Lab Technician or Faculty approval required (Software Issue).',
    approvalStatus: 'pending',
  })

  return notifications
}

export function buildApprovalDecisionNotifications(
  issue: IssueRecord,
  computer: ComputerRecord | undefined,
  repairRequest: RepairApprovalRequest,
  decision: RepairApprovalStatus,
  decidedByRole: ApprovedRole,
  decidedByName: string,
  users: readonly StaffUserRecord[],
  createdAt: string,
): AppNotification[] {
  const notifications: AppNotification[] = []
  const technicians = findAssignedTechniciansForLab(issue.labId, users)
  const decisionByLabel = `${decidedByName} (${decidedByRole})`

  // Notify assigned lab technician(s) of the decision
  for (const tech of technicians) {
    notifications.push({
      ...createBaseNotification({
        kind: 'approval_decision',
        eventKey: `approval_decision:${repairRequest.id}:${decision}:Lab Technician:${tech.id}`,
        recipientRole: 'Lab Technician',
        recipientName: tech.name,
        issue,
        computer,
        createdAt,
      }),
      approvalStatus: decision,
      approvalDecisionBy: decisionByLabel,
    })
  }

  // Notify reporter's role interface (Faculty or Super Admin)
  if (issue.reportedByRole !== 'Lab Technician') {
    notifications.push({
      ...createBaseNotification({
        kind: 'approval_decision',
        eventKey: `approval_decision:${repairRequest.id}:${decision}:${issue.reportedByRole}`,
        recipientRole: issue.reportedByRole,
        recipientName: issue.reportedByRole,
        issue,
        computer,
        createdAt,
      }),
      approvalStatus: decision,
      approvalDecisionBy: decisionByLabel,
    })
  }

  // Super Admin retains administrative visibility on software approvals
  if (issue.category === 'software') {
    notifications.push({
      ...createBaseNotification({
        kind: 'approval_decision',
        eventKey: `approval_decision:${repairRequest.id}:${decision}:Super Admin`,
        recipientRole: 'Super Admin',
        recipientName: 'Super Admin',
        issue,
        computer,
        createdAt,
      }),
      approvalStatus: decision,
      approvalDecisionBy: decisionByLabel,
    })
  }

  return notifications
}

export function getNotificationsForViewer(
  notifications: readonly AppNotification[],
  roleId: RoleId,
  displayName: string,
  assignedLabId?: string,
): AppNotification[] {
  if (roleId === 'super-admin') {
    return notifications.filter((n) => n.recipientRole === 'Super Admin')
  }
  if (roleId === 'faculty') {
    return notifications.filter((n) => n.recipientRole === 'Faculty')
  }
  return notifications.filter((n) => {
    if (n.recipientRole !== 'Lab Technician') return false
    if (assignedLabId) {
      return n.labId === assignedLabId
    }
    return n.recipientName.toLowerCase() === displayName.trim().toLowerCase()
  })
}
