import type {
  AppNotification,
  ApprovedRole,
  ComputerRecord,
  DiagnosticReport,
  IssueCategory,
  IssuePriority,
  IssueRecord,
  IssueStatus,
  NotificationKind,
  PhysicalInspectionStatus,
  SoftwareApprovalStatus,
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

export function formatSourceLabel(source: IssueRecord['source']): string {
  return source === 'AI_DETECTED' ? 'AI Detected' : 'User Reported'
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
    issueSource: args.issue.source,
    computerId: args.issue.computerId,
    computerHostname:
      args.computer?.hostname ?? `${args.issue.computerId.toLowerCase()}.campus.local`,
    issueCategory: args.issue.category,
    problemSummary: args.issue.title,
    priority: args.issue.priority,
    reporterName: args.issue.reportedByName,
    reporterRole: args.issue.reportedByRole,
    reportedAt: args.issue.reportedAt,
    diagnosticState: args.issue.diagnostic?.processingState,
    diagnosticResult: args.issue.diagnostic?.summary,
    suggestedCause: args.issue.diagnostic?.suggestedCause,
    suggestedSolution: args.issue.diagnostic?.suggestedSteps[0],
    workflowSummary: args.issue.diagnostic?.workflowSummary,
    softwareApprovalStatus: args.issue.softwareApproval?.status,
    physicalInspectionStatus: args.issue.physicalInspection?.status,
    createdAt: args.createdAt,
    isRead: false,
    emailDeliveryStatus: 'pending_backend_integration',
  }
}

export function buildIssueDetectedOrReportedNotifications(
  issue: IssueRecord,
  computer: ComputerRecord | undefined,
  users: readonly StaffUserRecord[],
  createdAt: string,
): AppNotification[] {
  const notifications: AppNotification[] = []
  const technicians = findAssignedTechniciansForLab(issue.labId, users)
  const kind: NotificationKind =
    issue.source === 'AI_DETECTED' ? 'ai_fault_detected' : 'issue_reported'
  const keyPrefix = issue.source === 'AI_DETECTED' ? 'ai_detected' : 'user_reported'

  // Route strictly to technician(s) assigned to the affected laboratory
  for (const tech of technicians) {
    notifications.push({
      ...createBaseNotification({
        kind,
        eventKey: `${keyPrefix}:${issue.id}:Lab Technician:${tech.id}`,
        recipientRole: 'Lab Technician',
        recipientName: tech.name,
        issue,
        computer,
        createdAt,
      }),
      workflowSummary:
        issue.category === 'hardware'
          ? 'Physical inspection workflow (notifications routed to assigned Lab Technician and Super Admin).'
          : 'Software Issue ready for direct Approve / Reject by Super Admin, Lab Technician, or Faculty.',
    })
  }

  // Super Admin receives Hardware inspection notifications and Software approval visibility
  notifications.push({
    ...createBaseNotification({
      kind,
      eventKey: `${keyPrefix}:${issue.id}:Super Admin`,
      recipientRole: 'Super Admin',
      recipientName: 'Super Admin',
      issue,
      computer,
      createdAt,
    }),
    workflowSummary:
      issue.category === 'hardware'
        ? 'Hardware Issue physical inspection notification (no approval buttons).'
        : 'Software Issue direct Approve / Reject available.',
  })

  // Software Issues are also routed to Faculty for single-role direct approval
  if (issue.category === 'software') {
    notifications.push({
      ...createBaseNotification({
        kind,
        eventKey: `${keyPrefix}:${issue.id}:Faculty`,
        recipientRole: 'Faculty',
        recipientName: 'Faculty',
        issue,
        computer,
        createdAt,
      }),
      workflowSummary:
        'Software Issue direct Approve / Reject available (single decision sufficient).',
    })
  }

  return notifications
}

export function buildAiDiagnosisNotifications(
  issue: IssueRecord,
  computer: ComputerRecord | undefined,
  diagnostic: DiagnosticReport,
  users: readonly StaffUserRecord[],
  createdAt: string,
): AppNotification[] {
  const notifications: AppNotification[] = []
  const technicians = findAssignedTechniciansForLab(issue.labId, users)

  for (const tech of technicians) {
    notifications.push({
      ...createBaseNotification({
        kind: 'ai_diagnosis',
        eventKey: `ai_diagnosis:${issue.id}:${diagnostic.processingState}:${diagnostic.evaluatedAt}:Lab Technician:${tech.id}`,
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
      workflowSummary: diagnostic.workflowSummary,
    })
  }

  if (issue.category === 'hardware') {
    notifications.push({
      ...createBaseNotification({
        kind: 'ai_diagnosis',
        eventKey: `ai_diagnosis:${issue.id}:${diagnostic.processingState}:${diagnostic.evaluatedAt}:Super Admin`,
        recipientRole: 'Super Admin',
        recipientName: 'Super Admin',
        issue,
        computer,
        createdAt,
      }),
      diagnosticState: diagnostic.processingState,
      diagnosticResult: diagnostic.summary,
      suggestedCause: diagnostic.suggestedCause,
      suggestedSolution: diagnostic.suggestedSteps[0] ?? 'Schedule local physical check.',
      workflowSummary: diagnostic.workflowSummary,
    })
  } else {
    for (const roleName of ['Super Admin', 'Faculty'] as const) {
      notifications.push({
        ...createBaseNotification({
          kind: 'ai_diagnosis',
          eventKey: `ai_diagnosis:${issue.id}:${diagnostic.processingState}:${diagnostic.evaluatedAt}:${roleName}`,
          recipientRole: roleName,
          recipientName: roleName,
          issue,
          computer,
          createdAt,
        }),
        diagnosticState: diagnostic.processingState,
        diagnosticResult: diagnostic.summary,
        suggestedCause: diagnostic.suggestedCause,
        suggestedSolution: diagnostic.suggestedSteps[0] ?? 'Apply approved software step.',
        workflowSummary: diagnostic.workflowSummary,
      })
    }
  }

  return notifications
}

export function buildSoftwareDecisionNotifications(
  issue: IssueRecord,
  computer: ComputerRecord | undefined,
  decision: SoftwareApprovalStatus,
  decidedByRole: ApprovedRole,
  decidedByName: string,
  users: readonly StaffUserRecord[],
  createdAt: string,
): AppNotification[] {
  const notifications: AppNotification[] = []
  const technicians = findAssignedTechniciansForLab(issue.labId, users)
  const decidedByLabel = `${decidedByName} (${decidedByRole})`

  for (const tech of technicians) {
    notifications.push({
      ...createBaseNotification({
        kind: 'software_approval_decision',
        eventKey: `software_decision:${issue.id}:${decision}:Lab Technician:${tech.id}`,
        recipientRole: 'Lab Technician',
        recipientName: tech.name,
        issue,
        computer,
        createdAt,
      }),
      softwareApprovalStatus: decision,
      decidedByLabel,
    })
  }

  for (const roleName of ['Super Admin', 'Faculty'] as const) {
    notifications.push({
      ...createBaseNotification({
        kind: 'software_approval_decision',
        eventKey: `software_decision:${issue.id}:${decision}:${roleName}`,
        recipientRole: roleName,
        recipientName: roleName,
        issue,
        computer,
        createdAt,
      }),
      softwareApprovalStatus: decision,
      decidedByLabel,
    })
  }

  return notifications
}

export function buildPhysicalInspectionNotifications(
  issue: IssueRecord,
  computer: ComputerRecord | undefined,
  inspectionStatus: PhysicalInspectionStatus,
  actorRole: ApprovedRole,
  actorName: string,
  users: readonly StaffUserRecord[],
  createdAt: string,
): AppNotification[] {
  const notifications: AppNotification[] = []
  const technicians = findAssignedTechniciansForLab(issue.labId, users)

  for (const tech of technicians) {
    notifications.push({
      ...createBaseNotification({
        kind: 'hardware_inspection_updated',
        eventKey: `hw_inspection:${issue.id}:${inspectionStatus}:${createdAt}:Lab Technician:${tech.id}`,
        recipientRole: 'Lab Technician',
        recipientName: tech.name,
        issue,
        computer,
        createdAt,
      }),
      physicalInspectionStatus: inspectionStatus,
      decidedByLabel: `${actorName} (${actorRole})`,
    })
  }

  notifications.push({
    ...createBaseNotification({
      kind: 'hardware_inspection_updated',
      eventKey: `hw_inspection:${issue.id}:${inspectionStatus}:${createdAt}:Super Admin`,
      recipientRole: 'Super Admin',
      recipientName: 'Super Admin',
      issue,
      computer,
      createdAt,
    }),
    physicalInspectionStatus: inspectionStatus,
    decidedByLabel: `${actorName} (${actorRole})`,
  })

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

const STOP_WORDS = new Set([
  'a',
  'an',
  'and',
  'after',
  'at',
  'before',
  'bench',
  'campus',
  'computer',
  'during',
  'for',
  'from',
  'in',
  'into',
  'is',
  'lab',
  'local',
  'not',
  'of',
  'on',
  'or',
  'pc',
  'row',
  'seat',
  'session',
  'the',
  'to',
  'under',
  'when',
  'with',
  'workstation',
])

function extractSimilarityTokens(title: string, diagnostic?: string): string[] {
  const combined = `${title} ${diagnostic ?? ''}`
    .toLowerCase()
    .replace(/\b[a-z]+\d+-pc-\d+\b/g, ' ')
    .replace(/\b\d+\.\d+\.\d+\.\d+\b/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')

  const unique = new Set<string>()
  for (const raw of combined.split(/\s+/)) {
    const word = raw.trim()
    if (word.length >= 3 && !STOP_WORDS.has(word)) {
      const stem = word.replace(/(ing|ed|es|s)$/, '')
      unique.add(stem.length >= 3 ? stem : word)
    }
  }
  return Array.from(unique)
}

function areDescriptionsSimilar(a: string[], b: string[]): boolean {
  if (a.length === 0 || b.length === 0) return false
  const setA = new Set(a)
  let intersection = 0
  for (const tok of b) {
    if (setA.has(tok)) intersection += 1
  }
  const union = new Set([...a, ...b]).size
  const jaccard = union > 0 ? intersection / union : 0
  return jaccard >= 0.45 || intersection >= 2
}

function parseTimestampMs(ts: string): number {
  const iso = ts.includes('T') ? ts : ts.replace(' ', 'T')
  const parsed = Date.parse(iso)
  return Number.isNaN(parsed) ? 0 : parsed
}

const PRIORITY_RANK: Record<IssuePriority, number> = {
  low: 1,
  medium: 2,
  high: 3,
}

export interface AffectedComputerSummary {
  issueId: string
  computerId: string
  computerHostname: string
  issueStatus: IssueStatus
  softwareApprovalStatus?: SoftwareApprovalStatus
  physicalInspectionStatus?: PhysicalInspectionStatus
}

export interface GroupedNotificationView {
  type: 'grouped'
  groupKey: string
  headline: string
  labId: string
  labName: string
  issueCategory: IssueCategory
  commonProblemDescription: string
  affectedComputers: AffectedComputerSummary[]
  affectedCount: number
  priority: IssuePriority
  commonDiagnosticFindings: string
  suggestedSolution: string
  approvalOrStatusSummary: string
  hasMixedStatuses: boolean
  earliestReportedAt: string
  latestReportedAt: string
  issueIds: string[]
  notificationIds: string[]
  isRead: boolean
}

export interface SingleNotificationView {
  type: 'single'
  notification: AppNotification
  issue?: IssueRecord
  notificationIds: string[]
  isRead: boolean
}

export type NotificationFeedItem = GroupedNotificationView | SingleNotificationView

function summarizeGroupStatuses(
  items: AffectedComputerSummary[],
  category: IssueCategory,
): {
  summary: string
  hasMixed: boolean
} {
  if (category === 'software') {
    const counts: Record<SoftwareApprovalStatus, number> = {
      pending: 0,
      approved: 0,
      rejected: 0,
    }
    for (const item of items) {
      const st = item.softwareApprovalStatus ?? 'pending'
      counts[st] += 1
    }
    const parts: string[] = []
    if (counts.approved > 0) parts.push(`${counts.approved} Approved`)
    if (counts.rejected > 0) parts.push(`${counts.rejected} Rejected`)
    if (counts.pending > 0) parts.push(`${counts.pending} Pending Approval`)
    return {
      summary: parts.join(' · ') || 'Pending Approval',
      hasMixed: parts.length > 1,
    }
  }

  const inspectionCounts = new Map<string, number>()
  for (const item of items) {
    const st = item.physicalInspectionStatus ?? item.issueStatus.replace('_', ' ')
    inspectionCounts.set(st, (inspectionCounts.get(st) ?? 0) + 1)
  }
  const parts = Array.from(inspectionCounts.entries()).map(
    ([label, count]) => `${count} ${label}`,
  )
  return {
    summary: parts.join(' · '),
    hasMixed: parts.length > 1,
  }
}

export function buildGroupedNotificationFeed(
  notifications: readonly AppNotification[],
  issues: readonly IssueRecord[],
  roleId: RoleId,
  displayName: string,
  assignedLabId: string | undefined,
  windowMinutes = 120,
): NotificationFeedItem[] {
  const viewerNotes = getNotificationsForViewer(
    notifications,
    roleId,
    displayName,
    assignedLabId,
  )

  if (viewerNotes.length === 0) return []

  const issueById = new Map(issues.map((i) => [i.id, i]))

  const perIssueLatest = new Map<
    string,
    { latest: AppNotification; noteIds: string[]; allRead: boolean }
  >()
  for (const note of viewerNotes) {
    const current = perIssueLatest.get(note.issueId)
    if (!current) {
      perIssueLatest.set(note.issueId, {
        latest: note,
        noteIds: [note.id],
        allRead: note.isRead,
      })
    } else {
      current.noteIds.push(note.id)
      current.allRead = current.allRead && note.isRead
    }
  }

  interface CandidateCluster {
    labId: string
    category: IssueCategory
    tokens: string[]
    minMs: number
    maxMs: number
    entries: { latest: AppNotification; noteIds: string[]; allRead: boolean; issue?: IssueRecord }[]
  }

  const windowMs = Math.max(5, windowMinutes) * 60 * 1000
  const clusters: CandidateCluster[] = []

  const sortedCandidates = Array.from(perIssueLatest.values()).sort(
    (a, b) => parseTimestampMs(a.latest.reportedAt) - parseTimestampMs(b.latest.reportedAt),
  )

  for (const cand of sortedCandidates) {
    const linkedIssue = issueById.get(cand.latest.issueId)
    const tokens = extractSimilarityTokens(
      linkedIssue?.title ?? cand.latest.problemSummary,
      linkedIssue?.diagnostic?.summary ?? cand.latest.diagnosticResult,
    )
    const reportedMs = parseTimestampMs(linkedIssue?.reportedAt ?? cand.latest.reportedAt)

    const matchedCluster = clusters.find(
      (c) =>
        c.labId === cand.latest.labId &&
        c.category === cand.latest.issueCategory &&
        areDescriptionsSimilar(c.tokens, tokens) &&
        Math.abs(reportedMs - c.minMs) <= windowMs &&
        Math.abs(reportedMs - c.maxMs) <= windowMs,
    )

    if (matchedCluster) {
      matchedCluster.entries.push({ ...cand, issue: linkedIssue })
      matchedCluster.minMs = Math.min(matchedCluster.minMs, reportedMs)
      matchedCluster.maxMs = Math.max(matchedCluster.maxMs, reportedMs)
    } else {
      clusters.push({
        labId: cand.latest.labId,
        category: cand.latest.issueCategory,
        tokens,
        minMs: reportedMs,
        maxMs: reportedMs,
        entries: [{ ...cand, issue: linkedIssue }],
      })
    }
  }

  const feed: NotificationFeedItem[] = []

  for (const cluster of clusters.reverse()) {
    if (cluster.entries.length === 1) {
      const only = cluster.entries[0]
      feed.push({
        type: 'single',
        notification: only.latest,
        issue: only.issue,
        notificationIds: only.noteIds,
        isRead: only.allRead,
      })
      continue
    }

    const first = cluster.entries[0].latest
    const affectedComputers: AffectedComputerSummary[] = cluster.entries.map((entry) => ({
      issueId: entry.latest.issueId,
      computerId: entry.latest.computerId,
      computerHostname: entry.latest.computerHostname,
      issueStatus: entry.issue?.status ?? 'open',
      softwareApprovalStatus: entry.issue?.softwareApproval?.status,
      physicalInspectionStatus: entry.issue?.physicalInspection?.status,
    }))

    let highestPriority: IssuePriority = 'low'
    for (const entry of cluster.entries) {
      if (PRIORITY_RANK[entry.latest.priority] > PRIORITY_RANK[highestPriority]) {
        highestPriority = entry.latest.priority
      }
    }

    const diagEntry = cluster.entries.find((e) => e.issue?.diagnostic)
    const commonDiag =
      diagEntry?.issue?.diagnostic?.summary ??
      first.diagnosticResult ??
      (cluster.category === 'hardware'
        ? 'Suspected common laboratory hardware symptom — physical inspection recommended.'
        : 'Common software/application symptom detected across laboratory units.')
    const suggestedSolution =
      diagEntry?.issue?.diagnostic?.suggestedSteps[0] ??
      first.suggestedSolution ??
      (cluster.category === 'hardware'
        ? 'Inspect physical power, cables, and local peripherals on affected benches.'
        : 'Verify shared application baseline or driver package across affected units.')

    const reportedTimes = cluster.entries
      .map((e) => e.issue?.reportedAt ?? e.latest.reportedAt)
      .sort()
    const statusInfo = summarizeGroupStatuses(affectedComputers, cluster.category)
    const allNoteIds = cluster.entries.flatMap((e) => e.noteIds)

    feed.push({
      type: 'grouped',
      groupKey: `GRP-${cluster.labId}-${cluster.category}-${cluster.entries.map((e) => e.latest.issueId).join('_')}`,
      headline: `Common ${cluster.category === 'hardware' ? 'Hardware' : 'Software'} Issue Detected — ${cluster.entries.length} Computers Affected`,
      labId: first.labId,
      labName: first.labName,
      issueCategory: cluster.category,
      commonProblemDescription: first.problemSummary,
      affectedComputers,
      affectedCount: cluster.entries.length,
      priority: highestPriority,
      commonDiagnosticFindings: commonDiag,
      suggestedSolution,
      approvalOrStatusSummary: statusInfo.summary,
      hasMixedStatuses: statusInfo.hasMixed,
      earliestReportedAt: reportedTimes[0],
      latestReportedAt: reportedTimes[reportedTimes.length - 1],
      issueIds: cluster.entries.map((e) => e.latest.issueId),
      notificationIds: allNoteIds,
      isRead: cluster.entries.every((e) => e.allRead),
    })
  }

  return feed
}
