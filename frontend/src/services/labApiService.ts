import { INITIAL_MOCK_DATASET } from '../data/mockSeedData'
import type {
  AppNotification,
  ApprovedRole,
  AuditEventType,
  AuditLogRecord,
  BulkImportComputersPayload,
  ComputerRecord,
  ComputerStatus,
  CreateIssuePayload,
  CreateUserPayload,
  DemoSimulationPreset,
  DetectionRunRecord,
  DiagnosticProcessingState,
  DiagnosticReport,
  IssueCategory,
  IssueHistoryEntry,
  IssuePriority,
  IssueRecord,
  IssueStatus,
  LabImportRecord,
  PhysicalInspectionRecord,
  PrototypeSettings,
  RegisterComputerPayload,
  SoftwareDecisionPayload,
  StaffUserRecord,
  UpdatePhysicalInspectionPayload,
  WorkspaceDataset,
} from '../types/labContract'
import type { RoleId } from '../types/navigation'
import {
  detectAbnormalConditionsForComputer,
  evaluateUnifiedDiagnostic,
  findActiveDuplicateDetection,
  formatLocalTimestamp,
} from './monitoringDetectionEngine'
import {
  appendNotificationsWithoutDuplicates,
  buildAiDiagnosisNotifications,
  buildIssueDetectedOrReportedNotifications,
  buildPhysicalInspectionNotifications,
  buildSoftwareDecisionNotifications,
  formatCategoryLabel,
  getNotificationsForViewer,
} from './notificationService'

export interface LabApiService {
  getDataset(): Promise<WorkspaceDataset>
  resetDemoData(): Promise<WorkspaceDataset>
  runMonitoringCycle(
    triggerSource: DetectionRunRecord['triggerSource'],
    actorName: string,
  ): Promise<WorkspaceDataset>
  simulateAbnormalCondition(
    preset: DemoSimulationPreset,
    actorName: string,
    targetLabId?: string,
  ): Promise<WorkspaceDataset>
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
  verifySoftwareIssue(issueId: string, actorRole: ApprovedRole, actorName: string): Promise<{ dataset: WorkspaceDataset; outcome: 'verified' | 'failed' | 'inconclusive'; summary: string }>
  decideSoftwareIssue(payload: SoftwareDecisionPayload): Promise<WorkspaceDataset>
  updatePhysicalInspection(
    payload: UpdatePhysicalInspectionPayload,
  ): Promise<WorkspaceDataset>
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
  markNotificationGroupRead(notificationIds: readonly string[]): Promise<WorkspaceDataset>
  markAllNotificationsRead(
    roleId: RoleId,
    displayName: string,
    assignedLabId?: string,
  ): Promise<WorkspaceDataset>
  updateSettings(
    partial: Partial<
      Omit<PrototypeSettings, 'gmailIntegrationStatus' | 'updatedAt'>
    >,
    actorRole: ApprovedRole,
    actorName: string,
  ): Promise<WorkspaceDataset>
}

export const STORAGE_KEY = 'campus_lab_ai_demo_workspace_v1'
const IPV4_REGEX =
  /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/

const AUTHORIZED_ROLES: readonly ApprovedRole[] = [
  'Super Admin',
  'Lab Technician',
  'Faculty',
]

export function canRoleApproveIssueCategory(
  role: ApprovedRole,
  category: IssueCategory,
): boolean {
  if (category === 'software') {
    return AUTHORIZED_ROLES.includes(role)
  }
  return false
}

export function normalizeIssueCategory(rawCategory: string): IssueCategory {
  const lower = rawCategory.trim().toLowerCase()
  if (lower === 'software') return 'software'
  return 'hardware'
}

function formatNow(): string {
  return formatLocalTimestamp(new Date())
}

function cloneSeed(): WorkspaceDataset {
  return structuredClone(INITIAL_MOCK_DATASET)
}

function createHistoryEntry(
  actorRole: ApprovedRole | 'System Demo' | 'Monitoring Agent',
  actorName: string,
  action: string,
  details: string,
): IssueHistoryEntry {
  return {
    id: `HIS-${Date.now().toString().slice(-5)}${Math.floor(10 + Math.random() * 90)}`,
    timestamp: formatNow(),
    actorRole,
    actorName,
    action,
    details,
  }
}

function migrateComputer(raw: ComputerRecord): ComputerRecord {
  const rawAny = raw as ComputerRecord & { osName?: string; registrationSource?: string }
  const sourceStr = rawAny.registrationSource as string | undefined
  const migratedSource: ComputerRecord['registrationSource'] =
    sourceStr === 'csv' || sourceStr === 'xlsx'
      ? 'xlsx'
      : sourceStr === 'manual'
        ? 'manual'
        : 'seed'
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
    registrationSource: migratedSource,
    telemetry: {
      cpuUsagePercent: raw.telemetry?.cpuUsagePercent ?? null,
      memoryUsagePercent: raw.telemetry?.memoryUsagePercent ?? null,
      diskUsagePercent: raw.telemetry?.diskUsagePercent ?? null,
      networkStatus:
        raw.telemetry?.networkStatus ??
        (raw.status === 'offline' ? 'disconnected' : 'connected'),
      serviceStatus: raw.telemetry?.serviceStatus ?? 'healthy',
      applicationFailureCount: raw.telemetry?.applicationFailureCount ?? 0,
      hardwareSensorWarning: raw.telemetry?.hardwareSensorWarning ?? null,
      errorEventSummary: raw.telemetry?.errorEventSummary ?? null,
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
    ? parsed.issues.map((rawIssue) => {
        const legacy = rawIssue as IssueRecord & { status: string }
        const category = normalizeIssueCategory(legacy.category)
        const rawStatusStr = legacy.status as string
        const normalizedStatus: IssueStatus =
          rawStatusStr === 'awaiting_approval'
            ? 'in_progress'
            : (legacy.status as IssueStatus)

        const source: IssueRecord['source'] =
          legacy.source === 'AI_DETECTED' || legacy.source === 'USER_REPORTED'
            ? legacy.source
            : legacy.reportedByRole === 'Monitoring Agent'
              ? 'AI_DETECTED'
              : 'USER_REPORTED'

        const diagnostic: DiagnosticReport | null = legacy.diagnostic
          ? {
              ...legacy.diagnostic,
              processingState:
                (legacy.diagnostic.processingState as string) === 'Pending Approval'
                  ? 'Completed'
                  : (legacy.diagnostic.processingState ?? 'Completed'),
              suggestedCause:
                legacy.diagnostic.suggestedCause || legacy.diagnostic.summary,
              workflowSummary:
                category === 'hardware'
                  ? 'Physical inspection workflow (notifications routed to assigned Lab Technician and Super Admin).'
                  : 'Direct Software Approval available to Super Admin, Lab Technician, or Faculty (one decision authorizes remediation).',
            }
          : null

        const softwareApproval =
          category === 'software'
            ? legacy.softwareApproval ?? {
                status: normalizedStatus === 'resolved' ? 'approved' : 'pending',
              }
            : null

        const physicalInspection: PhysicalInspectionRecord | null =
          category === 'hardware'
            ? legacy.physicalInspection ?? {
                status:
                  normalizedStatus === 'resolved'
                    ? 'Hardware Verified Physically'
                    : 'Not Started',
                suspectedFault: diagnostic?.suggestedCause ?? legacy.title,
                findings: '',
                updatedAt: legacy.updatedAt,
              }
            : null

        const history: readonly IssueHistoryEntry[] =
          Array.isArray(legacy.history) && legacy.history.length > 0
            ? legacy.history
            : [
                {
                  id: `HIS-MIG-${legacy.id}`,
                  timestamp: legacy.reportedAt,
                  actorRole: legacy.reportedByRole,
                  actorName: legacy.reportedByName,
                  action: source === 'AI_DETECTED' ? 'AI Fault Detected' : 'Issue Reported',
                  details: `${formatCategoryLabel(category)} recorded on ${legacy.computerId}.`,
                },
              ]

        return {
          ...legacy,
          source,
          category,
          status: normalizedStatus,
          diagnostic,
          softwareApproval,
          physicalInspection,
          history,
        }
      })
    : cloneSeed().issues

  const importHistory: readonly LabImportRecord[] = Array.isArray(
    parsed.importHistory,
  )
    ? parsed.importHistory.map((item) => ({
        ...item,
        source:
          (item.source as string) === 'csv'
            ? 'xlsx'
            : (item.source as LabImportRecord['source']),
      }))
    : cloneSeed().importHistory

  const detectionHistory: readonly DetectionRunRecord[] = Array.isArray(
    parsed.detectionHistory,
  )
    ? parsed.detectionHistory
    : cloneSeed().detectionHistory

  const issueSourceMap = new Map(issues.map((i) => [i.id, i.source]))
  const notifications = Array.isArray(parsed.notifications)
    ? parsed.notifications
        .filter((n) => (n.kind as string) !== 'approval_requested')
        .map((n) => ({
          ...n,
          issueSource: n.issueSource ?? issueSourceMap.get(n.issueId) ?? 'AI_DETECTED',
        }))
    : cloneSeed().notifications

  const auditLogs = Array.isArray(parsed.auditLogs)
    ? parsed.auditLogs
    : cloneSeed().auditLogs

  const settings: PrototypeSettings = {
    ...cloneSeed().settings,
    ...(parsed.settings ?? {}),
    commonIssueGroupWindowMinutes:
      parsed.settings?.commonIssueGroupWindowMinutes ?? 120,
    detectionThresholds: {
      ...cloneSeed().settings.detectionThresholds,
      ...(parsed.settings?.detectionThresholds ?? {}),
    },
    gmailIntegrationStatus: 'pending_backend_integration',
  }

  return {
    labs,
    computers,
    importHistory,
    detectionHistory,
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
  actorRole: ApprovedRole | 'System Demo' | 'Monitoring Agent',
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

function nextId(prefix: string, existingIds: readonly string[], start = 4020): string {
  const numericParts = existingIds
    .map((id) => Number(id.replace(`${prefix}-`, '')))
    .filter((n) => !Number.isNaN(n))
  const max = numericParts.length > 0 ? Math.max(...numericParts) : start
  return `${prefix}-${max + 1}`
}

function delay(ms = 90): Promise<void> {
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

function executeMonitoringAndDetection(
  baseStore: WorkspaceDataset,
  triggerSource: DetectionRunRecord['triggerSource'],
  actorName: string,
): WorkspaceDataset {
  const now = formatNow()
  let workingIssues = [...baseStore.issues]
  let workingAudits = [...baseStore.auditLogs]
  let workingNotifications: readonly AppNotification[] = baseStore.notifications
  let abnormalitiesFound = 0
  let newIssuesCreated = 0
  let duplicatesSkipped = 0

  for (const computer of baseStore.computers) {
    const ruleMatches = detectAbnormalConditionsForComputer(
      computer,
      baseStore.settings.detectionThresholds,
    )
    if (ruleMatches.length === 0) continue

    abnormalitiesFound += ruleMatches.length

    for (const match of ruleMatches) {
      const existingActive = findActiveDuplicateDetection(
        workingIssues,
        computer.id,
        match.ruleId,
        match.title,
      )
      if (existingActive) {
        duplicatesSkipped += 1
        continue
      }

      const id = nextId(
        'ISS',
        workingIssues.map((item) => item.id),
        4012,
      )

      const assignedTech = baseStore.users.find(
        (u) =>
          u.role === 'Lab Technician' &&
          u.isActive &&
          u.assignedLabId === computer.labId,
      )

      const diagnostic = evaluateUnifiedDiagnostic(
        {
          computerId: computer.id,
          labName: computer.labName,
          title: match.title,
          category: match.category,
          observedCondition: match.observedCondition,
        },
        computer,
        undefined,
        match,
      )

      const initialHistory: IssueHistoryEntry[] = [
        createHistoryEntry(
          'Monitoring Agent',
          'Monitoring Agent (Demo)',
          'AI Fault Detected',
          `Detected rule ${match.ruleId}: ${match.observedCondition} on ${computer.id}.`,
        ),
        createHistoryEntry(
          'System Demo',
          'Diagnostic Rule Engine',
          `AI Diagnosis ${diagnostic.processingState} (Simulated)`,
          diagnostic.summary,
        ),
      ]

      const newIssue: IssueRecord = {
        id,
        source: 'AI_DETECTED',
        detectionRuleId: match.ruleId,
        observedCondition: match.observedCondition,
        detectedAt: now,
        computerId: computer.id,
        labId: computer.labId,
        labName: computer.labName,
        title: match.title,
        description: match.description,
        category: match.category,
        priority: match.priority,
        status: assignedTech ? 'assigned' : 'open',
        reportedByRole: 'Monitoring Agent',
        reportedByName: 'Monitoring Agent (Demo)',
        assignedToName: assignedTech ? assignedTech.name : null,
        reportedAt: now,
        updatedAt: now,
        diagnostic,
        softwareApproval: match.category === 'software' ? { status: 'pending' } : null,
        physicalInspection:
          match.category === 'hardware'
            ? {
                status: 'Not Started',
                suspectedFault: match.suspectedFault ?? match.suggestedCause,
                findings: 'Awaiting technician physical inspection.',
                updatedAt: now,
              }
            : null,
        history: initialHistory,
      }

      newIssuesCreated += 1
      workingIssues = [newIssue, ...workingIssues]

      const detectAudit = createAuditEntry(
        'ai_issue_detected',
        'Monitoring Agent',
        'Monitoring Agent (Demo)',
        'issue',
        id,
        `AI Detection identified ${formatCategoryLabel(match.category)} on ${computer.id} (${match.title}) — Confidence: ${diagnostic.confidence}.`,
      )
      workingAudits = [detectAudit, ...workingAudits]

      const detectNotifications = buildIssueDetectedOrReportedNotifications(
        newIssue,
        computer,
        baseStore.users,
        now,
      )
      workingNotifications = appendNotificationsWithoutDuplicates(
        workingNotifications,
        detectNotifications,
      )
    }
  }

  const runId = nextId(
    'DET',
    baseStore.detectionHistory.map((d) => d.id),
    101,
  )

  const detectionRun: DetectionRunRecord = {
    id: runId,
    runAt: now,
    triggerSource,
    actorName,
    computersScanned: baseStore.computers.length,
    abnormalitiesFound,
    newIssuesCreated,
    duplicatesSkipped,
    status: newIssuesCreated > 0 ? 'Completed' : 'No New Faults',
    summary:
      newIssuesCreated > 0
        ? `Scanned ${baseStore.computers.length} workstations: created ${newIssuesCreated} AI_DETECTED issue(s), skipped ${duplicatesSkipped} duplicate active fault(s).`
        : `Scanned ${baseStore.computers.length} workstations: ${abnormalitiesFound} active condition(s) already tracked (${duplicatesSkipped} duplicates prevented).`,
  }

  const cycleAudit = createAuditEntry(
    'monitoring_cycle_run',
    'Monitoring Agent',
    actorName,
    'monitoring',
    runId,
    detectionRun.summary,
  )

  return {
    ...baseStore,
    issues: workingIssues,
    auditLogs: [cycleAudit, ...workingAudits],
    notifications: workingNotifications,
    detectionHistory: [detectionRun, ...baseStore.detectionHistory],
  }
}

export const mockLabApiService: LabApiService = {
  async getDataset() {
    return structuredClone(store)
  },

  async resetDemoData() {
    await delay(80)
    return commit(cloneSeed())
  },

  async runMonitoringCycle(triggerSource, actorName) {
    await delay(130)
    return commit(executeMonitoringAndDetection(store, triggerSource, actorName))
  },

  async simulateAbnormalCondition(preset, actorName, targetLabId) {
    await delay(140)
    const now = formatNow()
    const targetLabComputers = store.computers.filter((c) =>
      targetLabId ? c.labId === targetLabId : true,
    )
    const pool = targetLabComputers.length > 0 ? targetLabComputers : store.computers

    let updatedComputers = [...store.computers]

    if (preset === 'software_fault') {
      const candidate =
        pool.find(
          (c) =>
            c.status === 'online' &&
            c.telemetry.memoryUsagePercent !== null &&
            c.telemetry.memoryUsagePercent < store.settings.detectionThresholds.ramCriticalThresholdPercent,
        ) ??
        pool[0]

      if (candidate) {
        updatedComputers = updatedComputers.map((c) =>
          c.id === candidate.id
            ? {
                ...c,
                status: 'online',
                telemetry: {
                  ...c.telemetry,
                  cpuUsagePercent: 79,
                  memoryUsagePercent: 93,
                  serviceStatus: 'degraded',
                  errorEventSummary: 'Python runtime worker memory leak detected',
                  lastHeartbeatLabel: 'Just now (Simulated fault)',
                },
              }
            : c,
        )
      }
    } else if (preset === 'hardware_fault') {
      const candidate =
        pool.find(
          (c) =>
            c.status === 'online' &&
            !c.telemetry.hardwareSensorWarning,
        ) ??
        pool[0]

      if (candidate) {
        updatedComputers = updatedComputers.map((c) =>
          c.id === candidate.id
            ? {
                ...c,
                telemetry: {
                  ...c.telemetry,
                  hardwareSensorWarning: 'PSU +12V rail voltage ripple & thermal spike (Simulated)',
                  lastHeartbeatLabel: 'Just now (Simulated sensor alert)',
                },
              }
            : c,
        )
      }
    } else if (preset === 'common_software_outbreak') {
      const defaultLab =
        targetLabId ??
        pool.find((c) => c.labId === 'lab-cs-101')?.labId ??
        pool[0]?.labId
      const labUnits = updatedComputers
        .filter((c) => c.labId === defaultLab && c.status === 'online')
        .slice(0, 3)

      const targetIds = new Set(labUnits.map((u) => u.id))
      updatedComputers = updatedComputers.map((c) =>
        targetIds.has(c.id)
          ? {
              ...c,
              telemetry: {
                ...c.telemetry,
                applicationFailureCount:
                  Math.max(
                    store.settings.detectionThresholds.appFailureCountThreshold,
                    4,
                  ),
                errorEventSummary: 'Application startup failure in lab IDE runtime',
                lastHeartbeatLabel: `Updated ${now} (Simulated outage)`,
              },
            }
          : c,
      )
    }

    const storeWithTelemetry: WorkspaceDataset = {
      ...store,
      computers: updatedComputers,
    }

    return commit(
      executeMonitoringAndDetection(
        storeWithTelemetry,
        'demo_fault_simulation',
        actorName,
      ),
    )
  },

  async registerComputer(payload: RegisterComputerPayload) {
    await delay(90)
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
        serviceStatus: 'healthy',
        applicationFailureCount: 0,
        hardwareSensorWarning: null,
        errorEventSummary: null,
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
    await delay(120)
    if (!payload.actorLabId || payload.labId !== payload.actorLabId) {
      throw new Error(
        'Laboratory boundary enforcement: Bulk Excel (.xlsx) import is restricted to the logged-in technician’s assigned laboratory.',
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
        registrationSource: 'xlsx',
        telemetry: {
          cpuUsagePercent: item.status === 'offline' ? null : 20,
          memoryUsagePercent: item.status === 'offline' ? null : 38,
          diskUsagePercent: item.status === 'offline' ? null : 44,
          networkStatus: item.status === 'offline' ? 'disconnected' : 'connected',
          serviceStatus: 'healthy',
          applicationFailureCount: 0,
          hardwareSensorWarning: null,
          errorEventSummary: null,
          lastHeartbeatLabel: 'XLSX imported just now (Simulated)',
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
      source: 'xlsx',
      fileName: payload.fileName,
      importedByName: payload.actorName.trim() || 'Lab Technician',
      importedAt: now,
      totalRows: payload.totalRows,
      successCount: created.length,
      failedCount: rejectedCount,
      notes: `Excel import (${payload.fileName}): ${created.length} registered, ${rejectedCount} invalid or duplicate.`,
    }

    const audit = createAuditEntry(
      'computers_bulk_imported',
      'Lab Technician',
      payload.actorName.trim() || 'Lab Technician',
      'computer',
      lab.code,
      `Bulk imported ${created.length} workstation(s) into ${lab.name} from Excel workbook ${payload.fileName} (${rejectedCount} skipped).`,
    )

    return commit({
      ...store,
      computers: [...created, ...store.computers],
      importHistory: [importEntry, ...store.importHistory],
      auditLogs: [audit, ...store.auditLogs],
    })
  },

  async createIssue(payload: CreateIssuePayload) {
    await delay(100)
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

    const diagnostic = evaluateUnifiedDiagnostic(
      {
        computerId: computer.id,
        labName: computer.labName,
        title: payload.title.trim(),
        category,
        observedCondition: `Manual report by ${payload.reportedByRole}`,
      },
      computer,
    )

    const initialHistory: IssueHistoryEntry[] = [
      createHistoryEntry(
        payload.reportedByRole,
        payload.reportedByName.trim() || payload.reportedByRole,
        'User Reported Issue',
        `Manually reported ${payload.priority}-priority ${formatCategoryLabel(category)} on ${computer.id}: ${payload.title.trim()}.`,
      ),
      createHistoryEntry(
        'System Demo',
        'Diagnostic Rule Engine',
        `AI Diagnosis ${diagnostic.processingState} (Simulated)`,
        diagnostic.summary,
      ),
    ]

    const newIssue: IssueRecord = {
      id,
      source: 'USER_REPORTED',
      observedCondition: `Manual observation reported by ${payload.reportedByName.trim() || payload.reportedByRole} (${payload.reportedByRole})`,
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
      diagnostic,
      softwareApproval: category === 'software' ? { status: 'pending' } : null,
      physicalInspection:
        category === 'hardware'
          ? {
              status: 'Not Started',
              suspectedFault:
                diagnostic.suspectedFault ??
                `Suspected hardware issue: ${payload.title.trim()}`,
              findings: 'Awaiting technician physical inspection.',
              updatedAt: now,
            }
          : null,
      history: initialHistory,
    }

    const audit = createAuditEntry(
      'issue_reported',
      payload.reportedByRole,
      newIssue.reportedByName,
      'issue',
      id,
      `${payload.reportedByRole} manually reported (USER_REPORTED) ${payload.priority}-priority ${formatCategoryLabel(category)} on ${computer.id} (${newIssue.title}); diagnostic engine evaluated.`,
    )

    const routedNotifications = buildIssueDetectedOrReportedNotifications(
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
    await delay(90)
    const target = store.issues.find((item) => item.id === issueId)
    if (!target) {
      throw new Error(`Issue "${issueId}" was not found.`)
    }

    const now = formatNow()
    const historyEntry = createHistoryEntry(
      actorRole,
      actorName,
      'Status Updated',
      `Updated status to ${status.replace('_', ' ')}.`,
    )

    const updatedIssues = store.issues.map((item) =>
      item.id === issueId
        ? {
            ...item,
            status,
            updatedAt: now,
            history: [...item.history, historyEntry],
          }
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
    await delay(90)
    const target = store.issues.find((item) => item.id === issueId)
    if (!target) {
      throw new Error(`Issue "${issueId}" was not found.`)
    }

    const now = formatNow()
    const nextStatus: IssueStatus =
      target.status === 'open' ? 'assigned' : target.status

    const historyEntry = createHistoryEntry(
      actorRole,
      actorName,
      'Technician Assigned',
      `Assigned to Lab Technician ${assigneeName}.`,
    )

    const updatedIssues = store.issues.map((item) =>
      item.id === issueId
        ? {
            ...item,
            assignedToName: assigneeName,
            status: nextStatus,
            updatedAt: now,
            history: [...item.history, historyEntry],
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
    await delay(100)
    const target = store.issues.find((item) => item.id === issueId)
    if (!target) {
      throw new Error(`Issue "${issueId}" was not found.`)
    }

    const now = formatNow()
    const computer = store.computers.find((c) => c.id === target.computerId)
    const diagnostic = evaluateUnifiedDiagnostic(target, computer, requestedState)

    const historyEntry = createHistoryEntry(
      actorRole,
      actorName,
      `Diagnostic ${diagnostic.processingState} (Simulated)`,
      diagnostic.summary,
    )

    const updatedIssue: IssueRecord = {
      ...target,
      diagnostic,
      physicalInspection:
        target.category === 'hardware' && target.physicalInspection
          ? {
              ...target.physicalInspection,
              suspectedFault:
                diagnostic.suspectedFault ?? target.physicalInspection.suspectedFault,
            }
          : target.physicalInspection,
      updatedAt: now,
      history: [...target.history, historyEntry],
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
    await delay(80)
    const target = store.issues.find((item) => item.id === issueId)
    if (!target) {
      throw new Error(`Issue "${issueId}" was not found.`)
    }

    const now = formatNow()
    const computer = store.computers.find((c) => c.id === target.computerId)
    const baseDiagnostic =
      target.diagnostic ?? evaluateUnifiedDiagnostic(target, computer, nextState)

    const updatedDiagnostic: DiagnosticReport = {
      ...baseDiagnostic,
      evaluatedAt: now,
      processingState: nextState,
      isAdvisoryOnly: true,
    }

    const historyEntry = createHistoryEntry(
      actorRole,
      actorName,
      `Diagnostic State: ${nextState} (Sim.)`,
      `Diagnostic processing state marked ${nextState} (simulated prototype).`,
    )

    const updatedIssue: IssueRecord = {
      ...target,
      diagnostic: updatedDiagnostic,
      updatedAt: now,
      history: [...target.history, historyEntry],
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

  async verifySoftwareIssue(issueId, actorRole, actorName) {
    await delay(100)
    const issue = store.issues.find((item) => item.id === issueId)
    if (!issue) throw new Error(`Issue "${issueId}" was not found.`)
    if (issue.category !== 'software') throw new Error('Hardware issues require physical inspection.')
    if (issue.softwareApproval?.status !== 'approved') throw new Error('Software approval is required before verification.')
    if (issue.verification) throw new Error('Verification has already been recorded for this issue.')
    const now = formatNow()
    const verification = { outcome: 'verified' as const, evidence: 'Simulated post-remediation check passed.', summary: 'Simulated post-remediation check passed.', verifiedByRole: actorRole, verifiedByName: actorName, verifiedAt: now }
    const updated: IssueRecord = { ...issue, status: 'resolved', verification, updatedAt: now, history: [...issue.history, createHistoryEntry(actorRole, actorName, 'Verification verified', verification.evidence)] }
    const dataset = await commit({
      ...store,
      issues: store.issues.map((row) => row.id === issueId ? updated : row),
      auditLogs: [createAuditEntry('issue_verified', actorRole, actorName, 'issue', issueId, verification.evidence), ...store.auditLogs],
    })
    return { dataset, outcome: verification.outcome, summary: verification.summary }
  },

  async decideSoftwareIssue(payload: SoftwareDecisionPayload) {
    await delay(100)
    const targetIssue = store.issues.find((item) => item.id === payload.issueId)
    if (!targetIssue) {
      throw new Error(`Issue "${payload.issueId}" was not found.`)
    }

    const category = normalizeIssueCategory(targetIssue.category)
    if (category !== 'software') {
      throw new Error(
        'Permission denied: Hardware Issues follow a notification and physical-inspection workflow and cannot be approved or rejected.',
      )
    }
    if (!canRoleApproveIssueCategory(payload.actorRole, category)) {
      throw new Error(
        'Only an authorized role (Super Admin, Lab Technician, or Faculty) may decide Software Issues.',
      )
    }

    const currentDecision = targetIssue.softwareApproval?.status ?? 'pending'
    if (currentDecision !== 'pending') {
      throw new Error(
        `A single-role decision (${currentDecision}) has already been recorded for this Software Issue.`,
      )
    }

    const now = formatNow()
    const decidedByName = payload.decidedByName.trim() || payload.actorRole
    const computer = store.computers.find((c) => c.id === targetIssue.computerId)
    // Approval authorizes the next repair stage without falsely marking execution/verification complete
    const nextStatus: IssueStatus = 'in_progress'

    const historyEntry = createHistoryEntry(
      payload.actorRole,
      decidedByName,
      payload.decision === 'approved' ? 'Software Approved' : 'Software Rejected',
      payload.decision === 'approved'
        ? `Approved directly by ${payload.actorRole}; ready for remediation stage${payload.decisionNote.trim() ? `: ${payload.decisionNote.trim()}` : '.'}`
        : `Rejected by ${payload.actorRole}; preserved for further investigation (not resolved)${payload.decisionNote.trim() ? `: ${payload.decisionNote.trim()}` : '.'}`,
    )

    const updatedIssue: IssueRecord = {
      ...targetIssue,
      status: nextStatus,
      updatedAt: now,
      softwareApproval: {
        status: payload.decision,
        decidedByRole: payload.actorRole,
        decidedByName,
        decidedAt: now,
        decisionNote: payload.decisionNote.trim() || undefined,
        nextActionLabel:
          payload.decision === 'approved'
            ? 'Authorized for remediation — execute and verify before marking Resolved'
            : 'Preserved for further diagnostic investigation',
      },
      history: [...targetIssue.history, historyEntry],
    }

    const updatedIssues = store.issues.map((item) =>
      item.id === targetIssue.id ? updatedIssue : item,
    )

    const updatedNotifications = store.notifications.map((note) =>
      note.issueId === targetIssue.id
        ? {
            ...note,
            softwareApprovalStatus: payload.decision,
            decidedByLabel: `${decidedByName} (${payload.actorRole})`,
          }
        : note,
    )

    const decisionNotifications = buildSoftwareDecisionNotifications(
      updatedIssue,
      computer,
      payload.decision,
      payload.actorRole,
      decidedByName,
      store.users,
      now,
    )

    const audit = createAuditEntry(
      payload.decision === 'approved' ? 'software_approved' : 'software_rejected',
      payload.actorRole,
      decidedByName,
      'issue',
      targetIssue.id,
      `${payload.actorRole} (${decidedByName}) ${payload.decision} Software Issue on ${targetIssue.computerId} ("${targetIssue.title}").${payload.decision === 'rejected' ? ' Preserved for investigation (not resolved).' : ' Authorized next repair workflow stage.'}`,
    )

    return commit({
      ...store,
      issues: updatedIssues,
      auditLogs: [audit, ...store.auditLogs],
      notifications: appendNotificationsWithoutDuplicates(
        updatedNotifications,
        decisionNotifications,
      ),
    })
  },

  async updatePhysicalInspection(payload: UpdatePhysicalInspectionPayload) {
    await delay(100)
    const targetIssue = store.issues.find((item) => item.id === payload.issueId)
    if (!targetIssue) {
      throw new Error(`Issue "${payload.issueId}" was not found.`)
    }
    if (normalizeIssueCategory(targetIssue.category) !== 'hardware') {
      throw new Error('Physical inspection updates apply only to Hardware Issues.')
    }
    if (targetIssue.physicalInspection?.isSaved || targetIssue.physicalInspection?.inspectedByName) {
      throw new Error('Physical inspection has already been saved for this issue.')
    }

    const now = formatNow()
    const computer = store.computers.find((c) => c.id === targetIssue.computerId)
    const actorName = payload.actorName.trim() || payload.actorRole

    const nextInspection: PhysicalInspectionRecord = {
      status: payload.inspectionStatus,
      suspectedFault:
        targetIssue.physicalInspection?.suspectedFault ??
        targetIssue.diagnostic?.suspectedFault ??
        targetIssue.title,
      findings: payload.findings.trim(),
      inspectedByRole: payload.actorRole,
      inspectedByName: actorName,
      updatedAt: now,
      isSaved: true,
    }

    const nextIssueStatus: IssueStatus =
      payload.inspectionStatus === 'Hardware Verified Physically'
        ? 'resolved'
        : targetIssue.status === 'open' || targetIssue.status === 'assigned'
          ? 'in_progress'
          : targetIssue.status

    const historyEntry = createHistoryEntry(
      payload.actorRole,
      actorName,
      `Physical Inspection: ${payload.inspectionStatus}`,
      payload.findings.trim() || `Physical inspection updated to ${payload.inspectionStatus}.`,
    )

    const updatedIssue: IssueRecord = {
      ...targetIssue,
      status: nextIssueStatus,
      physicalInspection: nextInspection,
      updatedAt: now,
      history: [...targetIssue.history, historyEntry],
    }

    const updatedIssues = store.issues.map((item) =>
      item.id === targetIssue.id ? updatedIssue : item,
    )

    const updatedNotifications = store.notifications.map((note) =>
      note.issueId === targetIssue.id
        ? { ...note, physicalInspectionStatus: payload.inspectionStatus }
        : note,
    )

    const inspectionNotifications = buildPhysicalInspectionNotifications(
      updatedIssue,
      computer,
      payload.inspectionStatus,
      payload.actorRole,
      actorName,
      store.users,
      now,
    )

    const audit = createAuditEntry(
      'physical_inspection_updated',
      payload.actorRole,
      actorName,
      'issue',
      targetIssue.id,
      `${payload.actorRole} (${actorName}) updated physical inspection on ${targetIssue.computerId} Hardware Issue to "${payload.inspectionStatus}".`,
    )

    return commit({
      ...store,
      issues: updatedIssues,
      auditLogs: [audit, ...store.auditLogs],
      notifications: appendNotificationsWithoutDuplicates(
        updatedNotifications,
        inspectionNotifications,
      ),
    })
  },

  async updateComputerStatus(computerId, status, actorRole, actorName) {
    await delay(80)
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
    await delay(90)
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
    await delay(90)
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
    await delay(90)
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
    await delay(90)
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

  async markNotificationGroupRead(notificationIds) {
    const idSet = new Set(notificationIds)
    const updatedNotifications = store.notifications.map((note) =>
      idSet.has(note.id) ? { ...note, isRead: true } : note,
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
    await delay(90)
    const nextSettings: PrototypeSettings = {
      ...store.settings,
      ...partial,
      detectionThresholds: {
        ...store.settings.detectionThresholds,
        ...(partial.detectionThresholds ?? {}),
      },
      gmailIntegrationStatus: 'pending_backend_integration',
      updatedAt: formatNow(),
    }

    const audit = createAuditEntry(
      'settings_updated',
      actorRole,
      actorName,
      'settings',
      'workspace-settings',
      `${actorRole} updated workspace monitoring thresholds and preferences.`,
    )

    return commit({
      ...store,
      settings: nextSettings,
      auditLogs: [audit, ...store.auditLogs],
    })
  },
}
