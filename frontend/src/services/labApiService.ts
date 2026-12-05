import { INITIAL_MOCK_DATASET } from '../data/mockSeedData'
import type {
  ApprovalAuthorityRule,
  ApprovedRole,
  AuditEventType,
  AuditLogRecord,
  BulkImportComputersPayload,
  ComputerRecord,
  ComputerStatus,
  CreateIssuePayload,
  CreateUserPayload,
  DiagnosticProcessingState,
  DiagnosticReport,
  IssueCategory,
  IssuePriority,
  IssueRecord,
  IssueStatus,
  LabImportRecord,
  PrototypeSettings,
  RegisterComputerPayload,
  RepairApprovalRequest,
  RepairDecisionPayload,
  StaffUserRecord,
  SubmitRepairRequestPayload,
  WorkspaceDataset,
} from '../types/labContract'
import {
  appendNotificationsWithoutDuplicates,
  buildAiDiagnosisNotifications,
  buildApprovalDecisionNotifications,
  buildApprovalRequestedNotifications,
  buildIssueReportedNotifications,
  formatCategoryLabel,
  getNotificationsForViewer,
} from './notificationService'
import type { RoleId } from '../types/navigation'

/**
 * Contract-aligned API service boundary for INFRAMIND AI.
 *
 * Planned backend endpoints (when API-001 / API-002 / DIAG-001 / APPROVAL-001 land):
 * - GET    /api/workspace                       -> getDataset()
 * - POST   /api/computers                       -> registerComputer(payload)
 * - POST   /api/computers/bulk-import           -> bulkImportComputers(payload)
 * - POST   /api/issues                          -> createIssue(payload)
 * - PATCH  /api/issues/:id/status               -> updateIssueStatus(...)
 * - PATCH  /api/issues/:id/assign               -> assignIssue(...)
 * - POST   /api/issues/:id/diagnose             -> runRuleDiagnostic(...)
 * - PATCH  /api/issues/:id/diagnostic-state     -> updateDiagnosticState(...)
 * - POST   /api/issues/:id/repairs              -> submitRepairRequest(payload)
 * - POST   /api/repairs/:id/decision            -> decideRepairRequest(payload)
 * - PATCH  /api/computers/:id/status            -> updateComputerStatus(...)
 * - POST   /api/users                           -> createStaffUser(payload)
 * - PATCH  /api/users/:id                       -> toggleStaffUserStatus / updateStaffUserRole
 * - PATCH  /api/users/:id/assigned-lab          -> updateTechnicianLabAssignment(...)
 * - PATCH  /api/notifications/:id/read          -> markNotificationRead(...)
 * - PATCH  /api/settings                        -> updateSettings(...)
 */
export interface LabApiService {
  getDataset(): Promise<WorkspaceDataset>
  resetDemoData(): Promise<WorkspaceDataset>
  registerComputer(payload: RegisterComputerPayload): Promise<WorkspaceDataset>
  bulkImportComputers(payload: BulkImportComputersPayload): Promise<WorkspaceDataset>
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
    requestedState?: DiagnosticProcessingState,
  ): Promise<WorkspaceDataset>
  updateDiagnosticState(
    issueId: string,
    nextState: DiagnosticProcessingState,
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
  syncRegisteredTechnicianUser(input: {
    name: string
    email: string
    assignedLabId: string
  }): Promise<WorkspaceDataset>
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
  updateTechnicianLabAssignment(
    userId: string,
    assignedLabId: string,
    actorRole: ApprovedRole,
    actorName: string,
  ): Promise<WorkspaceDataset>
  markNotificationRead(notificationId: string): Promise<WorkspaceDataset>
  markAllNotificationsRead(
    roleId: RoleId,
    displayName: string,
    assignedLabId?: string,
  ): Promise<WorkspaceDataset>
  updateSettings(
    partial: Partial<
      Omit<
        PrototypeSettings,
        'requireSuperAdminApprovalForRepairs' | 'gmailIntegrationStatus' | 'updatedAt'
      >
    >,
    actorRole: ApprovedRole,
    actorName: string,
  ): Promise<WorkspaceDataset>
}

export const STORAGE_KEY = 'campus_lab_ai_demo_workspace_v1'
const IPV4_REGEX =
  /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/

export function getApprovalAuthorityForCategory(
  category: IssueCategory,
): ApprovalAuthorityRule {
  return category === 'hardware' ? 'super_admin_only' : 'technician_or_faculty'
}

export function getApprovalAuthorityLabel(category: IssueCategory): string {
  return category === 'hardware'
    ? 'Super Admin Only'
    : 'Lab Technician or Faculty'
}

export function canRoleApproveIssueCategory(
  role: ApprovedRole,
  category: IssueCategory,
): boolean {
  if (category === 'hardware') {
    return role === 'Super Admin'
  }
  return role === 'Lab Technician' || role === 'Faculty'
}

export function normalizeIssueCategory(rawCategory: string): IssueCategory {
  const lower = rawCategory.trim().toLowerCase()
  if (lower === 'software') return 'software'
  return 'hardware'
}

function formatNow(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`
}

function cloneSeed(): WorkspaceDataset {
  return structuredClone(INITIAL_MOCK_DATASET)
}

function migrateComputer(raw: ComputerRecord): ComputerRecord {
  const rawAny = raw as ComputerRecord & { osName?: string }
  return {
    ...raw,
    seatLabel: raw.seatLabel || 'Workstation Bay',
    osName:
      rawAny.osName ||
      (raw.osVersion?.toLowerCase().includes('windows')
        ? 'Windows'
        : 'Ubuntu Linux'),
    osVersion: raw.osVersion || 'LTS',
    processor: raw.processor || 'Standard Campus CPU Baseline',
    ram: raw.ram || '16 GB RAM',
    storage: raw.storage || '512 GB SSD',
    additionalSpecs: raw.additionalSpecs || 'Standard laboratory hardware profile',
    registeredAt: raw.registeredAt || '2026-11-15 09:00',
    registeredByName: raw.registeredByName || 'System Seed',
    registrationSource: raw.registrationSource || 'seed',
    telemetry: {
      cpuUsagePercent: raw.telemetry?.cpuUsagePercent ?? null,
      memoryUsagePercent: raw.telemetry?.memoryUsagePercent ?? null,
      diskUsagePercent: raw.telemetry?.diskUsagePercent ?? null,
      networkStatus:
        raw.telemetry?.networkStatus ??
        (raw.status === 'offline' ? 'disconnected' : 'connected'),
      lastHeartbeatLabel:
        raw.telemetry?.lastHeartbeatLabel ?? 'Seeded record (Simulated)',
      isSimulated: true,
    },
  }
}

function migrateDataset(parsed: Partial<WorkspaceDataset>): WorkspaceDataset {
  const labs =
    Array.isArray(parsed.labs) && parsed.labs.length > 0
      ? parsed.labs
      : cloneSeed().labs

  const defaultLabId = labs[0].id
  const computers = Array.isArray(parsed.computers)
    ? parsed.computers.map(migrateComputer)
    : cloneSeed().computers

  const users: readonly StaffUserRecord[] = Array.isArray(parsed.users)
    ? parsed.users.map((u) => {
        if (u.role !== 'Lab Technician') {
          return u
        }
        if (u.assignedLabId && labs.some((l) => l.id === u.assignedLabId)) {
          return u
        }
        const fallbackLab =
          u.name.includes('Patel') && labs.some((l) => l.id === 'lab-se-302')
            ? 'lab-se-302'
            : defaultLabId
        return { ...u, assignedLabId: fallbackLab }
      })
    : cloneSeed().users

  const issues: readonly IssueRecord[] = Array.isArray(parsed.issues)
    ? parsed.issues.map((issue) => {
        const category = normalizeIssueCategory(issue.category)
        const diagnostic: DiagnosticReport | null = issue.diagnostic
          ? {
              ...issue.diagnostic,
              processingState:
                issue.diagnostic.processingState ??
                (issue.repairRequest?.status === 'pending'
                  ? 'Pending Approval'
                  : issue.status === 'resolved'
                    ? 'Verified'
                    : issue.diagnostic.confidence === 'insufficient'
                      ? 'Unavailable'
                      : 'Completed'),
              suggestedCause:
                issue.diagnostic.suggestedCause || issue.diagnostic.summary,
              approvalRequirement:
                issue.diagnostic.approvalRequirement ||
                (category === 'hardware'
                  ? 'Requires Super Admin approval (Hardware Issue).'
                  : 'Lab Technician or Faculty may approve (Software Issue).'),
            }
          : null

        const repairRequest: RepairApprovalRequest | null = issue.repairRequest
          ? {
              ...issue.repairRequest,
              issueCategory: category,
              approvalAuthority: getApprovalAuthorityForCategory(category),
            }
          : null

        return {
          ...issue,
          category,
          diagnostic,
          repairRequest,
        }
      })
    : cloneSeed().issues

  const importHistory: readonly LabImportRecord[] = Array.isArray(
    parsed.importHistory,
  )
    ? parsed.importHistory
    : cloneSeed().importHistory

  const notifications = Array.isArray(parsed.notifications)
    ? parsed.notifications
    : cloneSeed().notifications

  const auditLogs = Array.isArray(parsed.auditLogs)
    ? parsed.auditLogs
    : cloneSeed().auditLogs

  const settings: PrototypeSettings = {
    ...cloneSeed().settings,
    ...(parsed.settings ?? {}),
    requireSuperAdminApprovalForRepairs: true,
    gmailIntegrationStatus: 'pending_backend_integration',
  }

  return {
    labs,
    computers,
    importHistory,
    issues,
    users,
    auditLogs,
    notifications,
    settings,
  }
}

function loadInitialStore(): WorkspaceDataset {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return cloneSeed()
    const parsed = JSON.parse(raw) as Partial<WorkspaceDataset>
    if (!parsed?.labs || !parsed?.computers || !parsed?.issues) {
      return cloneSeed()
    }
    return migrateDataset(parsed)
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
  requestedState?: DiagnosticProcessingState,
): DiagnosticReport {
  const evaluatedAt = formatNow()
  const approvalRequirement =
    issue.category === 'hardware'
      ? 'Requires Super Admin approval (Hardware Issue).'
      : 'Lab Technician or Faculty may approve (Software Issue).'

  if (requestedState === 'Failed') {
    return {
      evaluatedAt,
      confidence: 'insufficient',
      processingState: 'Failed',
      suggestedCause: 'Simulated telemetry collector timed out before log retrieval completed.',
      approvalRequirement,
      evidence: [
        `Simulated diagnostic agent failed to gather full telemetry for ${issue.computerId}.`,
        'Retry diagnostics or verify local workstation power and network connectivity.',
      ],
      suggestedSteps: [
        'Re-run diagnostic simulation once workstation session stabilizes.',
        `Perform local visual check at ${computer?.seatLabel ?? issue.labName}.`,
      ],
      summary: 'Simulated AI diagnostic run reported failure; manual verification needed.',
      requiresHardwareInspection: true,
      insufficientEvidenceReason: 'Simulated probe returned an incomplete log bundle.',
      isAdvisoryOnly: true,
    }
  }

  if (!computer || computer.status === 'offline' || requestedState === 'Unavailable') {
    return {
      evaluatedAt,
      confidence: 'insufficient',
      processingState: 'Unavailable',
      suggestedCause: 'Workstation unreachable (offline state — power, NIC link, or boot fault possible).',
      approvalRequirement,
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

  if (issue.category === 'hardware') {
    return {
      evaluatedAt,
      confidence: 'moderate',
      processingState: requestedState ?? 'Completed',
      suggestedCause: 'Potential physical port, cable, thermal, or hardware component fault.',
      approvalRequirement,
      evidence: [
        `Reported hardware symptom on ${computer.id} (${computer.seatLabel}).`,
        `Hardware profile: ${computer.processor}, ${computer.ram}, ${computer.storage}.`,
        `Simulated CPU: ${computer.telemetry.cpuUsagePercent ?? '--'}%, Memory: ${computer.telemetry.memoryUsagePercent ?? '--'}%.`,
      ],
      suggestedSteps: [
        'Inspect external cables, power connectors, NIC patch leads, and cooling airflow.',
        'Submit a Hardware Repair Approval Request for Super Admin sign-off if component work is needed.',
      ],
      summary: 'Physical hardware inspection recommended before any repair action.',
      requiresHardwareInspection: true,
      isAdvisoryOnly: true,
    }
  }

  return {
    evaluatedAt,
    confidence: 'moderate',
    processingState: requestedState ?? 'Completed',
    suggestedCause: 'Software package mismatch, driver drift, or configuration regression.',
    approvalRequirement,
    evidence: [
      `OS environment: ${computer.osName} ${computer.osVersion}.`,
      `Simulated CPU ${computer.telemetry.cpuUsagePercent ?? '--'}%, Disk ${computer.telemetry.diskUsagePercent ?? '--'}%.`,
    ],
    suggestedSteps: [
      'Check application error logs and verify lab software baseline version.',
      'Submit a Software Repair Approval Request (Lab Technician or Faculty may approve).',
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

function delay(ms = 100): Promise<void> {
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

  async registerComputer(payload: RegisterComputerPayload) {
    await delay(100)
    if (!payload.actorLabId) {
      throw new Error('No assigned laboratory is configured for this technician account.')
    }
    if (payload.labId !== payload.actorLabId) {
      throw new Error(
        'Laboratory boundary enforcement: Technicians may only register computers in their own assigned laboratory.',
      )
    }

    const lab = store.labs.find((l) => l.id === payload.actorLabId)
    if (!lab) {
      throw new Error('Assigned laboratory record was not found.')
    }

    const cleanId = payload.id.trim().toUpperCase()
    const cleanHostname = payload.hostname.trim().toLowerCase()
    const cleanIp = payload.ipAddress.trim()

    if (!cleanId || !cleanHostname || !cleanIp) {
      throw new Error('Computer ID, hostname, and IP address are required.')
    }
    if (!IPV4_REGEX.test(cleanIp)) {
      throw new Error(`Invalid IPv4 address "${cleanIp}".`)
    }
    if (
      !payload.osName.trim() ||
      !payload.osVersion.trim() ||
      !payload.processor.trim() ||
      !payload.ram.trim() ||
      !payload.storage.trim()
    ) {
      throw new Error('Operating system, version, processor, RAM, and storage are required.')
    }

    if (store.computers.some((c) => c.id.toUpperCase() === cleanId)) {
      throw new Error(`Duplicate Computer ID "${cleanId}" already exists.`)
    }
    if (store.computers.some((c) => c.hostname.toLowerCase() === cleanHostname)) {
      throw new Error(`Duplicate hostname "${cleanHostname}" already exists.`)
    }

    const now = formatNow()
    const newComputer: ComputerRecord = {
      id: cleanId,
      hostname: cleanHostname,
      labId: lab.id,
      labName: lab.name,
      seatLabel: payload.seatLabel?.trim() || `${lab.code} Bay`,
      osName: payload.osName.trim(),
      osVersion: payload.osVersion.trim(),
      processor: payload.processor.trim(),
      ram: payload.ram.trim(),
      storage: payload.storage.trim(),
      additionalSpecs: payload.additionalSpecs.trim() || 'Standard lab configuration',
      ipAddress: cleanIp,
      status: payload.status,
      registeredAt: now,
      registeredByName: payload.actorName.trim() || 'Lab Technician',
      registrationSource: 'manual',
      telemetry: {
        cpuUsagePercent: payload.status === 'offline' ? null : 18,
        memoryUsagePercent: payload.status === 'offline' ? null : 35,
        diskUsagePercent: payload.status === 'offline' ? null : 42,
        networkStatus: payload.status === 'offline' ? 'disconnected' : 'connected',
        lastHeartbeatLabel: 'Registered just now (Simulated)',
        isSimulated: true,
      },
    }

    const importEntry: LabImportRecord = {
      id: nextId(
        'IMP',
        store.importHistory.map((item) => item.id),
        102,
      ),
      labId: lab.id,
      labName: lab.name,
      source: 'manual',
      importedByName: newComputer.registeredByName,
      importedAt: now,
      totalRows: 1,
      successCount: 1,
      failedCount: 0,
      notes: `Manually registered ${newComputer.id} (${newComputer.hostname}).`,
    }

    const audit = createAuditEntry(
      'computer_registered',
      'Lab Technician',
      newComputer.registeredByName,
      'computer',
      newComputer.id,
      `Registered ${newComputer.id} (${newComputer.hostname}) in ${lab.name}.`,
    )

    return commit({
      ...store,
      computers: [newComputer, ...store.computers],
      importHistory: [importEntry, ...store.importHistory],
      auditLogs: [audit, ...store.auditLogs],
    })
  },

  async bulkImportComputers(payload: BulkImportComputersPayload) {
    await delay(140)
    if (!payload.actorLabId || payload.labId !== payload.actorLabId) {
      throw new Error(
        'Laboratory boundary enforcement: Bulk CSV import is restricted to the logged-in technician’s assigned laboratory.',
      )
    }

    const lab = store.labs.find((l) => l.id === payload.actorLabId)
    if (!lab) {
      throw new Error('Assigned laboratory record was not found.')
    }

    const existingIds = new Set(store.computers.map((c) => c.id.toUpperCase()))
    const existingHosts = new Set(store.computers.map((c) => c.hostname.toLowerCase()))
    const now = formatNow()
    const created: ComputerRecord[] = []
    let rejectedCount = payload.failedCount

    for (const item of payload.computers) {
      const cleanId = item.id.trim().toUpperCase()
      const cleanHost = item.hostname.trim().toLowerCase()
      if (!cleanId || !cleanHost || existingIds.has(cleanId) || existingHosts.has(cleanHost)) {
        rejectedCount += 1
        continue
      }
      existingIds.add(cleanId)
      existingHosts.add(cleanHost)
      created.push({
        id: cleanId,
        hostname: cleanHost,
        labId: lab.id,
        labName: lab.name,
        seatLabel: item.seatLabel?.trim() || `${lab.code} Bay`,
        osName: item.osName.trim(),
        osVersion: item.osVersion.trim(),
        processor: item.processor.trim(),
        ram: item.ram.trim(),
        storage: item.storage.trim(),
        additionalSpecs: item.additionalSpecs.trim() || 'Standard lab configuration',
        ipAddress: item.ipAddress.trim(),
        status: item.status,
        registeredAt: now,
        registeredByName: payload.actorName.trim() || 'Lab Technician',
        registrationSource: 'csv',
        telemetry: {
          cpuUsagePercent: item.status === 'offline' ? null : 20,
          memoryUsagePercent: item.status === 'offline' ? null : 38,
          diskUsagePercent: item.status === 'offline' ? null : 44,
          networkStatus: item.status === 'offline' ? 'disconnected' : 'connected',
          lastHeartbeatLabel: 'CSV imported just now (Simulated)',
          isSimulated: true,
        },
      })
    }

    const importEntry: LabImportRecord = {
      id: nextId(
        'IMP',
        store.importHistory.map((item) => item.id),
        102,
      ),
      labId: lab.id,
      labName: lab.name,
      source: 'csv',
      fileName: payload.fileName,
      importedByName: payload.actorName.trim() || 'Lab Technician',
      importedAt: now,
      totalRows: payload.totalRows,
      successCount: created.length,
      failedCount: rejectedCount,
      notes: `CSV import (${payload.fileName}): ${created.length} registered, ${rejectedCount} invalid or duplicate.`,
    }

    const audit = createAuditEntry(
      'computers_bulk_imported',
      'Lab Technician',
      payload.actorName.trim() || 'Lab Technician',
      'computer',
      lab.code,
      `Bulk imported ${created.length} workstation(s) into ${lab.name} from ${payload.fileName} (${rejectedCount} skipped).`,
    )

    return commit({
      ...store,
      computers: [...created, ...store.computers],
      importHistory: [importEntry, ...store.importHistory],
      auditLogs: [audit, ...store.auditLogs],
    })
  },

  async createIssue(payload: CreateIssuePayload) {
    await delay(120)
    const computer = store.computers.find((c) => c.id === payload.computerId)
    if (!computer) {
      throw new Error(`Computer "${payload.computerId}" was not found.`)
    }

    const category = normalizeIssueCategory(payload.category)
    const now = formatNow()
    const id = nextId(
      'ISS',
      store.issues.map((item) => item.id),
      4012,
    )

    const assignedTech = store.users.find(
      (u) =>
        u.role === 'Lab Technician' &&
        u.isActive &&
        u.assignedLabId === computer.labId,
    )

    const newIssue: IssueRecord = {
      id,
      computerId: computer.id,
      labId: computer.labId,
      labName: computer.labName,
      title: payload.title.trim(),
      description: payload.description.trim(),
      category,
      priority: payload.priority as IssuePriority,
      status: assignedTech ? 'assigned' : 'open',
      reportedByRole: payload.reportedByRole,
      reportedByName: payload.reportedByName.trim() || payload.reportedByRole,
      assignedToName: assignedTech ? assignedTech.name : null,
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
      `${payload.reportedByRole} reported ${payload.priority}-priority ${formatCategoryLabel(category)} on ${computer.id} (${newIssue.title}).`,
    )

    const routedNotifications = buildIssueReportedNotifications(
      newIssue,
      computer,
      store.users,
      now,
    )

    return commit({
      ...store,
      issues: [newIssue, ...store.issues],
      auditLogs: [audit, ...store.auditLogs],
      notifications: appendNotificationsWithoutDuplicates(
        store.notifications,
        routedNotifications,
      ),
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

  async runRuleDiagnostic(issueId, actorRole, actorName, requestedState) {
    await delay(120)
    const target = store.issues.find((item) => item.id === issueId)
    if (!target) {
      throw new Error(`Issue "${issueId}" was not found.`)
    }

    const now = formatNow()
    const computer = store.computers.find((c) => c.id === target.computerId)
    const diagnostic = evaluateRuleDiagnostic(target, computer, requestedState)

    const updatedIssue: IssueRecord = {
      ...target,
      diagnostic,
      updatedAt: now,
    }

    const updatedIssues = store.issues.map((item) =>
      item.id === issueId ? updatedIssue : item,
    )

    const audit = createAuditEntry(
      'diagnostic_evaluated',
      actorRole,
      actorName,
      'issue',
      issueId,
      `Diagnostic simulation state "${diagnostic.processingState}" recorded for ${target.computerId} (${diagnostic.confidence} confidence, advisory only).`,
    )

    const diagNotifications = buildAiDiagnosisNotifications(
      updatedIssue,
      computer,
      diagnostic,
      store.users,
      now,
    )

    return commit({
      ...store,
      issues: updatedIssues,
      auditLogs: [audit, ...store.auditLogs],
      notifications: appendNotificationsWithoutDuplicates(
        store.notifications,
        diagNotifications,
      ),
    })
  },

  async updateDiagnosticState(issueId, nextState, actorRole, actorName) {
    await delay(100)
    const target = store.issues.find((item) => item.id === issueId)
    if (!target) {
      throw new Error(`Issue "${issueId}" was not found.`)
    }

    const now = formatNow()
    const computer = store.computers.find((c) => c.id === target.computerId)
    const baseDiagnostic =
      target.diagnostic ?? evaluateRuleDiagnostic(target, computer, nextState)

    const updatedDiagnostic: DiagnosticReport = {
      ...baseDiagnostic,
      evaluatedAt: now,
      processingState: nextState,
      isAdvisoryOnly: true,
    }

    const updatedIssue: IssueRecord = {
      ...target,
      diagnostic: updatedDiagnostic,
      updatedAt: now,
    }

    const updatedIssues = store.issues.map((item) =>
      item.id === issueId ? updatedIssue : item,
    )

    const audit = createAuditEntry(
      'diagnostic_state_updated',
      actorRole,
      actorName,
      'issue',
      issueId,
      `Diagnostic simulation state updated to "${nextState}" for ${target.computerId} (simulated prototype status).`,
    )

    const diagNotifications = buildAiDiagnosisNotifications(
      updatedIssue,
      computer,
      updatedDiagnostic,
      store.users,
      now,
    )

    return commit({
      ...store,
      issues: updatedIssues,
      auditLogs: [audit, ...store.auditLogs],
      notifications: appendNotificationsWithoutDuplicates(
        store.notifications,
        diagNotifications,
      ),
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

    const reqId = nextId('REQ', existingReqIds, 205)
    const now = formatNow()
    const category = normalizeIssueCategory(target.category)
    const authority = getApprovalAuthorityForCategory(category)

    const repairRequest: RepairApprovalRequest = {
      id: reqId,
      issueId: target.id,
      computerId: target.computerId,
      issueCategory: category,
      approvalAuthority: authority,
      requestedByRole: payload.requestedByRole,
      requestedByName: payload.requestedByName.trim() || payload.requestedByRole,
      requestedAt: now,
      proposedAction: payload.proposedAction.trim(),
      estimatedImpact: payload.estimatedImpact.trim() || 'Minimal lab disruption',
      status: 'pending',
    }

    const computer = store.computers.find((c) => c.id === target.computerId)
    const nextDiagnostic: DiagnosticReport | null = target.diagnostic
      ? {
          ...target.diagnostic,
          processingState: 'Pending Approval',
          approvalRequirement:
            category === 'hardware'
              ? 'Requires Super Admin approval (Hardware Issue).'
              : 'Lab Technician or Faculty may approve (Software Issue).',
        }
      : null

    const updatedIssue: IssueRecord = {
      ...target,
      status: 'awaiting_approval',
      diagnostic: nextDiagnostic,
      repairRequest,
      updatedAt: now,
    }

    const updatedIssues = store.issues.map((item) =>
      item.id === target.id ? updatedIssue : item,
    )

    const audit = createAuditEntry(
      'repair_requested',
      payload.requestedByRole,
      repairRequest.requestedByName,
      'repair_request',
      reqId,
      `Submitted ${formatCategoryLabel(category)} repair approval request for ${target.computerId} (${target.title}). Authority: ${getApprovalAuthorityLabel(category)}.`,
    )

    const approvalNotifications = buildApprovalRequestedNotifications(
      updatedIssue,
      computer,
      repairRequest,
      store.users,
      now,
    )

    return commit({
      ...store,
      issues: updatedIssues,
      auditLogs: [audit, ...store.auditLogs],
      notifications: appendNotificationsWithoutDuplicates(
        store.notifications,
        approvalNotifications,
      ),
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

    const category = normalizeIssueCategory(targetIssue.category)
    if (!canRoleApproveIssueCategory(payload.actorRole, category)) {
      const ruleText =
        category === 'hardware'
          ? 'Permission denied: Only Super Admin can approve or reject Hardware Issue repair requests.'
          : 'Permission denied: Only an authorized Lab Technician or Faculty role can approve or reject Software Issue repair requests.'
      throw new Error(ruleText)
    }

    const now = formatNow()
    const computer = store.computers.find((c) => c.id === targetIssue.computerId)

    const updatedRepairRequest: RepairApprovalRequest = {
      ...targetIssue.repairRequest,
      status: payload.decision,
      reviewedByRole: payload.actorRole,
      reviewedByName: payload.reviewedByName.trim() || payload.actorRole,
      reviewedAt: now,
      reviewNote: payload.reviewNote.trim() || undefined,
    }

    const updatedDiagnostic: DiagnosticReport | null = targetIssue.diagnostic
      ? {
          ...targetIssue.diagnostic,
          processingState:
            payload.decision === 'approved' ? 'Completed' : targetIssue.diagnostic.processingState,
        }
      : null

    const updatedIssue: IssueRecord = {
      ...targetIssue,
      status: 'in_progress',
      updatedAt: now,
      diagnostic: updatedDiagnostic,
      repairRequest: updatedRepairRequest,
    }

    const updatedIssues = store.issues.map((item) =>
      item.id === targetIssue.id ? updatedIssue : item,
    )

    const updatedExistingNotifications = store.notifications.map((note) =>
      note.issueId === targetIssue.id && note.kind === 'approval_requested'
        ? {
            ...note,
            approvalStatus: payload.decision,
            approvalDecisionBy: `${updatedRepairRequest.reviewedByName} (${payload.actorRole})`,
          }
        : note,
    )

    const decisionNotifications = buildApprovalDecisionNotifications(
      updatedIssue,
      computer,
      updatedRepairRequest,
      payload.decision,
      payload.actorRole,
      updatedRepairRequest.reviewedByName ?? payload.actorRole,
      store.users,
      now,
    )

    const audit = createAuditEntry(
      payload.decision === 'approved' ? 'repair_approved' : 'repair_rejected',
      payload.actorRole,
      updatedRepairRequest.reviewedByName ?? payload.actorRole,
      'repair_request',
      payload.requestId,
      `${payload.actorRole} (${updatedRepairRequest.reviewedByName}) ${payload.decision} ${formatCategoryLabel(category)} repair request for ${targetIssue.computerId} (${targetIssue.title}). Authority: ${getApprovalAuthorityLabel(category)}.`,
    )

    return commit({
      ...store,
      issues: updatedIssues,
      auditLogs: [audit, ...store.auditLogs],
      notifications: appendNotificationsWithoutDuplicates(
        updatedExistingNotifications,
        decisionNotifications,
      ),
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
    const assignedLabId =
      payload.role === 'Lab Technician'
        ? payload.assignedLabId || store.labs[0]?.id
        : undefined

    const newUser: StaffUserRecord = {
      id,
      name: payload.name.trim(),
      email: payload.email.trim(),
      role: payload.role,
      department: payload.department.trim() || 'Campus Laboratory Operations',
      assignedLabId,
      isActive: true,
      createdAt: formatNow().slice(0, 10),
    }

    const audit = createAuditEntry(
      'user_created',
      actorRole,
      actorName,
      'user',
      id,
      `Created ${payload.role} directory entry for ${newUser.name}.`,
    )

    return commit({
      ...store,
      users: [newUser, ...store.users],
      auditLogs: [audit, ...store.auditLogs],
    })
  },

  async syncRegisteredTechnicianUser(input) {
    await delay(60)
    const lab = store.labs.find((l) => l.id === input.assignedLabId)
    if (!lab) {
      throw new Error('Selected laboratory was not found.')
    }

    const existing = store.users.find(
      (u) => u.email.toLowerCase() === input.email.trim().toLowerCase(),
    )
    if (existing) {
      const updatedUsers = store.users.map((u) =>
        u.id === existing.id
          ? {
              ...u,
              name: input.name.trim(),
              role: 'Lab Technician' as const,
              assignedLabId: lab.id,
              isActive: true,
            }
          : u,
      )
      return commit({
        ...store,
        users: updatedUsers,
      })
    }

    const id = nextId(
      'USR',
      store.users.map((u) => u.id),
      105,
    )
    const newTech: StaffUserRecord = {
      id,
      name: input.name.trim(),
      email: input.email.trim(),
      role: 'Lab Technician',
      department: `${lab.code} Technical Support`,
      assignedLabId: lab.id,
      isActive: true,
      createdAt: formatNow().slice(0, 10),
    }

    const audit = createAuditEntry(
      'user_created',
      'Lab Technician',
      newTech.name,
      'user',
      id,
      `Registered Lab Technician ${newTech.name} assigned to ${lab.name}.`,
    )

    return commit({
      ...store,
      users: [newTech, ...store.users],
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
      `${nextActive ? 'Activated' : 'Deactivated'} ${target.role} record ${target.name}.`,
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

    const assignedLabId =
      role === 'Lab Technician'
        ? target.assignedLabId || store.labs[0]?.id
        : undefined

    const updatedUsers = store.users.map((u) =>
      u.id === userId ? { ...u, role, assignedLabId } : u,
    )

    const audit = createAuditEntry(
      'user_updated',
      actorRole,
      actorName,
      'user',
      userId,
      `Updated role for ${target.name} to ${role}.`,
    )

    return commit({
      ...store,
      users: updatedUsers,
      auditLogs: [audit, ...store.auditLogs],
    })
  },

  async updateTechnicianLabAssignment(userId, assignedLabId, actorRole, actorName) {
    await delay(100)
    if (actorRole !== 'Super Admin') {
      throw new Error(
        'Only Super Admin may modify Lab Technician laboratory assignments.',
      )
    }

    const target = store.users.find((u) => u.id === userId)
    if (!target) {
      throw new Error(`User "${userId}" was not found.`)
    }
    if (target.role !== 'Lab Technician') {
      throw new Error('Only Lab Technician accounts can be assigned to a laboratory.')
    }

    const lab = store.labs.find((l) => l.id === assignedLabId)
    if (!lab) {
      throw new Error(`Laboratory "${assignedLabId}" was not found.`)
    }

    const updatedUsers = store.users.map((u) =>
      u.id === userId ? { ...u, assignedLabId: lab.id } : u,
    )

    const audit = createAuditEntry(
      'user_updated',
      actorRole,
      actorName,
      'user',
      userId,
      `Assigned Lab Technician ${target.name} to ${lab.name}.`,
    )

    return commit({
      ...store,
      users: updatedUsers,
      auditLogs: [audit, ...store.auditLogs],
    })
  },

  async markNotificationRead(notificationId) {
    const updatedNotifications = store.notifications.map((note) =>
      note.id === notificationId ? { ...note, isRead: true } : note,
    )
    return commit({
      ...store,
      notifications: updatedNotifications,
    })
  },

  async markAllNotificationsRead(roleId, displayName, assignedLabId) {
    const viewerIds = new Set(
      getNotificationsForViewer(
        store.notifications,
        roleId,
        displayName,
        assignedLabId,
      ).map((item) => item.id),
    )

    const updatedNotifications = store.notifications.map((note) =>
      viewerIds.has(note.id) ? { ...note, isRead: true } : note,
    )
    return commit({
      ...store,
      notifications: updatedNotifications,
    })
  },

  async updateSettings(partial, actorRole, actorName) {
    await delay(100)
    const nextSettings: PrototypeSettings = {
      ...store.settings,
      ...partial,
      requireSuperAdminApprovalForRepairs: true,
      gmailIntegrationStatus: 'pending_backend_integration',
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
