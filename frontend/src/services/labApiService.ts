import { INITIAL_MOCK_DATASET } from '../data/mockSeedData'
import type {
  ApprovedRole,
  AuditEventType,
  AuditLogRecord,
  ComputerRecord,
  ComputerStatus,
  CreateIssuePayload,
  CreateUserPayload,
  DiagnosticReport,
  IssuePriority,
  IssueRecord,
  IssueStatus,
  PrototypeSettings,
  RepairDecisionPayload,
  StaffUserRecord,
  SubmitRepairRequestPayload,
  WorkspaceDataset,
} from '../types/labContract'

/**
 * Contract-aligned API service boundary for INFRAMIND AI.
 *
 * Planned backend endpoints (when API-001 / API-002 / DIAG-001 / APPROVAL-001 land):
 * - GET    /api/workspace              -> getDataset()
 * - POST   /api/issues                 -> createIssue(payload)
 * - PATCH  /api/issues/:id/status      -> updateIssueStatus(...)
 * - PATCH  /api/issues/:id/assign      -> assignIssue(...)
 * - POST   /api/issues/:id/diagnose    -> runRuleDiagnostic(issueId, actorRole, actorName)
 * - POST   /api/issues/:id/repairs     -> submitRepairRequest(payload)
 * - POST   /api/repairs/:id/decision   -> decideRepairRequest(payload)
 * - PATCH  /api/computers/:id/status   -> updateComputerStatus(...)
 * - POST   /api/users                  -> createStaffUser(payload)
 * - PATCH  /api/users/:id              -> updateStaffUser(...)
 * - PATCH  /api/settings               -> updateSettings(...)
 */
export interface LabApiService {
  getDataset(): Promise<WorkspaceDataset>
  resetDemoData(): Promise<WorkspaceDataset>
  createIssue(payload: CreateIssuePayload): Promise<WorkspaceDataset>
  updateIssueStatus(
    issueId: string,
    status: IssueStatus,
    actorRole: ApprovedRole,
    actorName: string,
  ): Promise<WorkspaceDataset>
  assignIssue(
    issueId: string,
    assigneeName: string,
    actorRole: ApprovedRole,
    actorName: string,
  ): Promise<WorkspaceDataset>
  runRuleDiagnostic(
    issueId: string,
    actorRole: ApprovedRole,
    actorName: string,
  ): Promise<WorkspaceDataset>
  submitRepairRequest(payload: SubmitRepairRequestPayload): Promise<WorkspaceDataset>
  decideRepairRequest(payload: RepairDecisionPayload): Promise<WorkspaceDataset>
  updateComputerStatus(
    computerId: string,
    status: ComputerStatus,
    actorRole: ApprovedRole,
    actorName: string,
  ): Promise<WorkspaceDataset>
  createStaffUser(
    payload: CreateUserPayload,
    actorRole: ApprovedRole,
    actorName: string,
  ): Promise<WorkspaceDataset>
  toggleStaffUserStatus(
    userId: string,
    actorRole: ApprovedRole,
    actorName: string,
  ): Promise<WorkspaceDataset>
  updateStaffUserRole(
    userId: string,
    role: ApprovedRole,
    actorRole: ApprovedRole,
    actorName: string,
  ): Promise<WorkspaceDataset>
  updateSettings(
    partial: Partial<Omit<PrototypeSettings, 'requireSuperAdminApprovalForRepairs' | 'updatedAt'>>,
    actorRole: ApprovedRole,
    actorName: string,
  ): Promise<WorkspaceDataset>
}

const STORAGE_KEY = 'campus_lab_ai_demo_workspace_v1'

function formatNow(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`
}

function cloneSeed(): WorkspaceDataset {
  return structuredClone(INITIAL_MOCK_DATASET)
}

function loadInitialStore(): WorkspaceDataset {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return cloneSeed()
    const parsed = JSON.parse(raw) as WorkspaceDataset
    if (!parsed?.labs || !parsed?.computers || !parsed?.issues) {
      return cloneSeed()
    }
    return parsed
  } catch {
    return cloneSeed()
  }
}

function saveStore(dataset: WorkspaceDataset): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(dataset))
  } catch {
    // Ignore storage quota / privacy mode errors in prototype mode
  }
}

function createAuditEntry(
  eventType: AuditEventType,
  actorRole: ApprovedRole | 'System Demo',
  actorName: string,
  targetType: AuditLogRecord['targetType'],
  targetId: string,
  summary: string,
): AuditLogRecord {
  const suffix = Math.floor(100 + Math.random() * 900)
  return {
    id: `AUD-${Date.now().toString().slice(-4)}${suffix}`,
    timestamp: formatNow(),
    eventType,
    actorRole,
    actorName,
    targetType,
    targetId,
    summary,
  }
}

function evaluateRuleDiagnostic(
  issue: IssueRecord,
  computer: ComputerRecord | undefined,
): DiagnosticReport {
  const evaluatedAt = formatNow()

  if (!computer || computer.status === 'offline') {
    return {
      evaluatedAt,
      confidence: 'insufficient',
      evidence: [
        `Workstation ${issue.computerId} is currently marked offline.`,
        'Live telemetry and remote host logs are unavailable while offline.',
      ],
      suggestedSteps: [
        `Perform physical inspection at ${computer?.seatLabel ?? issue.labName}.`,
        'Verify power supply, Ethernet link LED, and local boot prompt.',
      ],
      summary:
        'Insufficient remote evidence because the workstation is offline; hands-on inspection required.',
      requiresHardwareInspection: true,
      insufficientEvidenceReason:
        'Offline workstation cannot provide simulated system logs.',
      isAdvisoryOnly: true,
    }
  }

  if (issue.category === 'network') {
    return {
      evaluatedAt,
      confidence: 'high',
      evidence: [
        `Simulated network state for ${computer.id}: ${computer.telemetry.networkStatus}.`,
        `Assigned lab subnet IP: ${computer.ipAddress}.`,
      ],
      suggestedSteps: [
        'Verify campus DHCP lease renewal and DNS resolution on workstation.',
        'Inspect wall-jack patch cable and switch port status if packet loss persists.',
      ],
      summary: 'Advisory network path verification recommended based on simulated telemetry.',
      requiresHardwareInspection: computer.telemetry.networkStatus === 'disconnected',
      isAdvisoryOnly: true,
    }
  }

  if (issue.category === 'hardware' || issue.category === 'peripherals') {
    return {
      evaluatedAt,
      confidence: 'moderate',
      evidence: [
        `Reported hardware/peripheral symptom on ${computer.id} (${computer.seatLabel}).`,
        `Simulated CPU: ${computer.telemetry.cpuUsagePercent ?? '--'}%, Memory: ${computer.telemetry.memoryUsagePercent ?? '--'}%.`,
      ],
      suggestedSteps: [
        'Inspect external cables, power connectors, and peripheral ports.',
        'Schedule physical hardware check if symptom recurs under load.',
      ],
      summary: 'Physical hardware or peripheral inspection recommended before any repair.',
      requiresHardwareInspection: true,
      isAdvisoryOnly: true,
    }
  }

  return {
    evaluatedAt,
    confidence: 'moderate',
    evidence: [
      `OS environment: ${computer.osVersion}.`,
      `Simulated CPU ${computer.telemetry.cpuUsagePercent ?? '--'}%, Disk ${computer.telemetry.diskUsagePercent ?? '--'}%.`,
    ],
    suggestedSteps: [
      'Check application error logs and verify lab software baseline version.',
      'Re-test workflow using a clean session profile.',
    ],
    summary: 'Advisory software configuration check generated from rule-based demo logic.',
    requiresHardwareInspection: false,
    isAdvisoryOnly: true,
  }
}

function nextId(prefix: string, existingIds: readonly string[], start = 4020): string {
  const numericParts = existingIds
    .map((id) => Number(id.replace(`${prefix}-`, '')))
    .filter((n) => !Number.isNaN(n))
  const max = numericParts.length > 0 ? Math.max(...numericParts) : start
  return `${prefix}-${max + 1}`
}

function delay(ms = 120): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

let store: WorkspaceDataset = loadInitialStore()

export function getSeededMockSnapshot(): WorkspaceDataset {
  return structuredClone(store)
}

function commit(next: WorkspaceDataset): WorkspaceDataset {
  store = next
  saveStore(next)
  return structuredClone(next)
}

export const mockLabApiService: LabApiService = {
  async getDataset() {
    return structuredClone(store)
  },

  async resetDemoData() {
    await delay(100)
    return commit(cloneSeed())
  },

  async createIssue(payload: CreateIssuePayload) {
    await delay(120)
    const computer = store.computers.find((c) => c.id === payload.computerId)
    if (!computer) {
      throw new Error(`Computer "${payload.computerId}" was not found.`)
    }

    const now = formatNow()
    const id = nextId(
      'ISS',
      store.issues.map((item) => item.id),
      4012,
    )

    const newIssue: IssueRecord = {
      id,
      computerId: computer.id,
      labId: computer.labId,
      labName: computer.labName,
      title: payload.title.trim(),
      description: payload.description.trim(),
      category: payload.category,
      priority: payload.priority as IssuePriority,
      status: 'open',
      reportedByRole: payload.reportedByRole,
      reportedByName: payload.reportedByName.trim() || payload.reportedByRole,
      assignedToName: null,
      reportedAt: now,
      updatedAt: now,
      diagnostic: null,
      repairRequest: null,
    }

    const audit = createAuditEntry(
      'issue_reported',
      payload.reportedByRole,
      newIssue.reportedByName,
      'issue',
      id,
      `${payload.reportedByRole} reported ${payload.priority}-priority ${payload.category} issue on ${computer.id} (${newIssue.title}).`,
    )

    return commit({
      ...store,
      issues: [newIssue, ...store.issues],
      auditLogs: [audit, ...store.auditLogs],
    })
  },

  async updateIssueStatus(issueId, status, actorRole, actorName) {
    await delay(100)
    const target = store.issues.find((item) => item.id === issueId)
    if (!target) {
      throw new Error(`Issue "${issueId}" was not found.`)
    }

    const updatedIssues = store.issues.map((item) =>
      item.id === issueId
        ? { ...item, status, updatedAt: formatNow() }
        : item,
    )

    const audit = createAuditEntry(
      'issue_status_updated',
      actorRole,
      actorName,
      'issue',
      issueId,
      `Updated ${target.computerId} issue ("${target.title}") status to ${status.replace('_', ' ')}.`,
    )

    return commit({
      ...store,
      issues: updatedIssues,
      auditLogs: [audit, ...store.auditLogs],
    })
  },

  async assignIssue(issueId, assigneeName, actorRole, actorName) {
    await delay(100)
    const target = store.issues.find((item) => item.id === issueId)
    if (!target) {
      throw new Error(`Issue "${issueId}" was not found.`)
    }

    const nextStatus: IssueStatus =
      target.status === 'open' ? 'assigned' : target.status

    const updatedIssues = store.issues.map((item) =>
      item.id === issueId
        ? {
            ...item,
            assignedToName: assigneeName,
            status: nextStatus,
            updatedAt: formatNow(),
          }
        : item,
    )

    const audit = createAuditEntry(
      'issue_assigned',
      actorRole,
      actorName,
      'issue',
      issueId,
      `Assigned ${target.computerId} issue ("${target.title}") to Lab Technician ${assigneeName}.`,
    )

    return commit({
      ...store,
      issues: updatedIssues,
      auditLogs: [audit, ...store.auditLogs],
    })
  },

  async runRuleDiagnostic(issueId, actorRole, actorName) {
    await delay(140)
    const target = store.issues.find((item) => item.id === issueId)
    if (!target) {
      throw new Error(`Issue "${issueId}" was not found.`)
    }

    const computer = store.computers.find((c) => c.id === target.computerId)
    const diagnostic = evaluateRuleDiagnostic(target, computer)

    const updatedIssues = store.issues.map((item) =>
      item.id === issueId
        ? {
            ...item,
            diagnostic,
            updatedAt: formatNow(),
          }
        : item,
    )

    const audit = createAuditEntry(
      'diagnostic_evaluated',
      actorRole,
      actorName,
      'issue',
      issueId,
      `Evaluated advisory rule-based diagnostics for ${target.computerId} (${diagnostic.confidence} confidence).`,
    )

    return commit({
      ...store,
      issues: updatedIssues,
      auditLogs: [audit, ...store.auditLogs],
    })
  },

  async submitRepairRequest(payload: SubmitRepairRequestPayload) {
    await delay(120)
    const target = store.issues.find((item) => item.id === payload.issueId)
    if (!target) {
      throw new Error(`Issue "${payload.issueId}" was not found.`)
    }

    const existingReqIds = store.issues
      .map((i) => i.repairRequest?.id)
      .filter((id): id is string => Boolean(id))

    const reqId = nextId('REQ', existingReqIds, 204)
    const now = formatNow()

    const repairRequest = {
      id: reqId,
      issueId: target.id,
      computerId: target.computerId,
      requestedByRole: 'Lab Technician' as const,
      requestedByName: payload.requestedByName.trim() || 'Lab Technician',
      requestedAt: now,
      proposedAction: payload.proposedAction.trim(),
      estimatedImpact: payload.estimatedImpact.trim() || 'Minimal lab disruption',
      status: 'pending' as const,
    }

    const updatedIssues = store.issues.map((item) =>
      item.id === target.id
        ? {
            ...item,
            status: 'awaiting_approval' as const,
            repairRequest,
            updatedAt: now,
          }
        : item,
    )

    const audit = createAuditEntry(
      'repair_requested',
      'Lab Technician',
      repairRequest.requestedByName,
      'repair_request',
      reqId,
      `Submitted advisory repair approval request for ${target.computerId} (${target.title}).`,
    )

    return commit({
      ...store,
      issues: updatedIssues,
      auditLogs: [audit, ...store.auditLogs],
    })
  },

  async decideRepairRequest(payload: RepairDecisionPayload) {
    await delay(120)
    const targetIssue = store.issues.find(
      (item) => item.repairRequest?.id === payload.requestId,
    )
    if (!targetIssue || !targetIssue.repairRequest) {
      throw new Error(`Repair request "${payload.requestId}" was not found.`)
    }

    const now = formatNow()
    const nextIssueStatus: IssueStatus =
      payload.decision === 'approved' ? 'in_progress' : 'in_progress'

    const updatedIssues = store.issues.map((item) =>
      item.id === targetIssue.id && item.repairRequest
        ? {
            ...item,
            status: nextIssueStatus,
            updatedAt: now,
            repairRequest: {
              ...item.repairRequest,
              status: payload.decision,
              reviewedByRole: 'Super Admin' as const,
              reviewedByName: payload.reviewedByName.trim() || 'Super Admin',
              reviewedAt: now,
              reviewNote: payload.reviewNote.trim() || undefined,
            },
          }
        : item,
    )

    const audit = createAuditEntry(
      payload.decision === 'approved' ? 'repair_approved' : 'repair_rejected',
      'Super Admin',
      payload.reviewedByName.trim() || 'Super Admin',
      'repair_request',
      payload.requestId,
      `${payload.decision === 'approved' ? 'Approved' : 'Rejected'} repair request for ${targetIssue.computerId} (${targetIssue.title}).`,
    )

    return commit({
      ...store,
      issues: updatedIssues,
      auditLogs: [audit, ...store.auditLogs],
    })
  },

  async updateComputerStatus(computerId, status, actorRole, actorName) {
    await delay(100)
    const target = store.computers.find((c) => c.id === computerId)
    if (!target) {
      throw new Error(`Computer "${computerId}" was not found.`)
    }

    const updatedComputers = store.computers.map((c) =>
      c.id === computerId
        ? {
            ...c,
            status,
            telemetry: {
              ...c.telemetry,
              networkStatus:
                status === 'offline' ? ('disconnected' as const) : ('connected' as const),
              lastHeartbeatLabel: 'Updated just now (Simulated)',
            },
          }
        : c,
    )

    const audit = createAuditEntry(
      'computer_status_updated',
      actorRole,
      actorName,
      'computer',
      computerId,
      `Marked simulated workstation ${computerId} status as ${status}.`,
    )

    return commit({
      ...store,
      computers: updatedComputers,
      auditLogs: [audit, ...store.auditLogs],
    })
  },

  async createStaffUser(payload: CreateUserPayload, actorRole, actorName) {
    await delay(100)
    const id = nextId(
      'USR',
      store.users.map((u) => u.id),
      105,
    )
    const newUser: StaffUserRecord = {
      id,
      name: payload.name.trim(),
      email: payload.email.trim(),
      role: payload.role,
      department: payload.department.trim() || 'Campus Laboratory Operations',
      isActive: true,
      createdAt: formatNow().slice(0, 10),
    }

    const audit = createAuditEntry(
      'user_created',
      actorRole,
      actorName,
      'user',
      id,
      `Created ${payload.role} directory entry for ${newUser.name} (${id}).`,
    )

    return commit({
      ...store,
      users: [newUser, ...store.users],
      auditLogs: [audit, ...store.auditLogs],
    })
  },

  async toggleStaffUserStatus(userId, actorRole, actorName) {
    await delay(100)
    const target = store.users.find((u) => u.id === userId)
    if (!target) {
      throw new Error(`User "${userId}" was not found.`)
    }

    const nextActive = !target.isActive
    const updatedUsers = store.users.map((u) =>
      u.id === userId ? { ...u, isActive: nextActive } : u,
    )

    const audit = createAuditEntry(
      'user_updated',
      actorRole,
      actorName,
      'user',
      userId,
      `${nextActive ? 'Activated' : 'Deactivated'} ${target.role} record ${target.name} (${userId}).`,
    )

    return commit({
      ...store,
      users: updatedUsers,
      auditLogs: [audit, ...store.auditLogs],
    })
  },

  async updateStaffUserRole(userId, role, actorRole, actorName) {
    await delay(100)
    const target = store.users.find((u) => u.id === userId)
    if (!target) {
      throw new Error(`User "${userId}" was not found.`)
    }

    const updatedUsers = store.users.map((u) =>
      u.id === userId ? { ...u, role } : u,
    )

    const audit = createAuditEntry(
      'user_updated',
      actorRole,
      actorName,
      'user',
      userId,
      `Updated role for ${target.name} (${userId}) to ${role}.`,
    )

    return commit({
      ...store,
      users: updatedUsers,
      auditLogs: [audit, ...store.auditLogs],
    })
  },

  async updateSettings(partial, actorRole, actorName) {
    await delay(100)
    const nextSettings: PrototypeSettings = {
      ...store.settings,
      ...partial,
      requireSuperAdminApprovalForRepairs: true,
      updatedAt: formatNow(),
    }

    const audit = createAuditEntry(
      'settings_updated',
      actorRole,
      actorName,
      'settings',
      'workspace-settings',
      `${actorRole} updated workspace prototype preferences.`,
    )

    return commit({
      ...store,
      settings: nextSettings,
      auditLogs: [audit, ...store.auditLogs],
    })
  },
}
