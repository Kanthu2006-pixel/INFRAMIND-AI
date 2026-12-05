import type {
  ComputerRecord,
  DetectionThresholds,
  DiagnosticConfidence,
  DiagnosticProcessingState,
  DiagnosticReport,
  IssueCategory,
  IssuePriority,
  IssueRecord,
} from '../types/labContract'

export interface DetectedFaultRuleMatch {
  ruleId: string
  category: IssueCategory
  priority: IssuePriority
  title: string
  observedCondition: string
  description: string
  evidence: string[]
  suggestedCause: string
  suspectedFault?: string
  suggestedSteps: string[]
  confidence: DiagnosticConfidence
  uncertaintyNote?: string
  insufficientEvidenceReason?: string
}

export function evaluateUnifiedDiagnostic(
  issue: Pick<IssueRecord, 'computerId' | 'labName' | 'title' | 'category' | 'observedCondition'>,
  computer: ComputerRecord | undefined,
  requestedState?: DiagnosticProcessingState,
  overrideRuleMatch?: DetectedFaultRuleMatch,
): DiagnosticReport {
  const now = formatLocalTimestamp(new Date())
  const workflowSummary =
    issue.category === 'hardware'
      ? 'Physical inspection workflow (notifications routed to assigned Lab Technician and Super Admin; no approval buttons).'
      : 'Direct Software Approval available to Super Admin, Lab Technician, or Faculty (one decision authorizes remediation).'

  if (requestedState === 'Failed') {
    return {
      evaluatedAt: now,
      confidence: 'insufficient',
      processingState: 'Failed',
      suggestedCause: 'Simulated telemetry collector timed out before diagnostic snapshot completed.',
      suspectedFault:
        issue.category === 'hardware'
          ? 'Suspected hardware check timeout (unverified — physical bench inspection required)'
          : undefined,
      workflowSummary,
      evidence: [
        `Simulated monitoring probe timed out querying ${issue.computerId}.`,
        'Partial telemetry buffer discarded; retry scan or inspect workstation locally.',
      ],
      suggestedSteps: [
        'Re-run Monitoring Scan once network session stabilizes.',
        `Perform local visual check at ${computer?.seatLabel ?? issue.labName}.`,
      ],
      summary: 'Rule-based diagnostic simulation failed to gather full telemetry.',
      requiresHardwareInspection: issue.category === 'hardware',
      insufficientEvidenceReason: 'Simulated collector returned incomplete evidence.',
      uncertaintyNote: 'Confidence downgraded due to incomplete telemetry probe.',
      isAdvisoryOnly: true,
    }
  }

  if (!computer || computer.status === 'offline' || requestedState === 'Unavailable') {
    const hardwareOfflineEvidence = [
      `Workstation ${issue.computerId} status is offline (network: ${computer?.telemetry.networkStatus ?? 'disconnected'}).`,
      computer?.telemetry.hardwareSensorWarning
        ? `Last sensor indicator before offline: ${computer.telemetry.hardwareSensorWarning}.`
        : 'Remote telemetry logs and live OS counters are unreachable while offline.',
    ]
    return {
      evaluatedAt: now,
      confidence: 'insufficient',
      processingState: 'Unavailable',
      suggestedCause:
        overrideRuleMatch?.suggestedCause ??
        'Workstation unreachable (offline state — power, Ethernet carrier loss, or storage boot halt possible).',
      suspectedFault:
        issue.category === 'hardware'
          ? overrideRuleMatch?.suspectedFault ??
            `Suspected hardware power, link, or boot fault on ${issue.computerId} (not verified by AI)`
          : undefined,
      workflowSummary,
      evidence: overrideRuleMatch?.evidence ?? hardwareOfflineEvidence,
      suggestedSteps:
        overrideRuleMatch?.suggestedSteps ?? [
          `Perform physical bench inspection at ${computer?.seatLabel ?? issue.labName}.`,
          'Verify power cable, wall-jack Ethernet link LED, and local POST/boot screen.',
        ],
      summary:
        'Insufficient remote evidence because workstation is offline; hands-on inspection required.',
      requiresHardwareInspection: true,
      insufficientEvidenceReason:
        'Workstation is offline so live OS process and event logs cannot be collected remotely.',
      uncertaintyNote:
        'Uncertainty: remote rule engine cannot confirm physical failure cause without physical inspection.',
      isAdvisoryOnly: true,
    }
  }

  if (overrideRuleMatch) {
    return {
      evaluatedAt: now,
      confidence: overrideRuleMatch.confidence,
      processingState: requestedState ?? 'Completed',
      suggestedCause: overrideRuleMatch.suggestedCause,
      suspectedFault: overrideRuleMatch.suspectedFault,
      workflowSummary,
      evidence: overrideRuleMatch.evidence,
      suggestedSteps: overrideRuleMatch.suggestedSteps,
      summary: overrideRuleMatch.description,
      requiresHardwareInspection: overrideRuleMatch.category === 'hardware',
      insufficientEvidenceReason: overrideRuleMatch.insufficientEvidenceReason,
      uncertaintyNote: overrideRuleMatch.uncertaintyNote,
      isAdvisoryOnly: true,
    }
  }

  const t = computer.telemetry
  if (issue.category === 'hardware') {
    return {
      evaluatedAt: now,
      confidence: 'moderate',
      processingState: requestedState ?? 'Completed',
      suggestedCause:
        t.hardwareSensorWarning ??
        'Suspected physical cable, cooling fan, USB/peripheral port, or internal hardware fault.',
      suspectedFault: `Suspected physical hardware anomaly: ${issue.title} (AI advisory — physical check required)`,
      workflowSummary,
      evidence: [
        `Simulated telemetry snapshot on ${computer.id} (${computer.seatLabel}).`,
        `Hardware profile: ${computer.processor}, ${computer.ram}, ${computer.storage}.`,
        t.hardwareSensorWarning
          ? `Sensor warning: ${t.hardwareSensorWarning}.`
          : `CPU ${t.cpuUsagePercent ?? '--'}%, Memory ${t.memoryUsagePercent ?? '--'}%, Network ${t.networkStatus}.`,
      ],
      suggestedSteps: [
        'Inspect physical connectors, cooling fans, and peripheral ports at the workstation bench.',
        'Record verified physical inspection findings and status updates before closing.',
      ],
      summary:
        'Rule-based advisory analysis flagged a suspected hardware fault requiring hands-on inspection.',
      requiresHardwareInspection: true,
      uncertaintyNote:
        'Uncertainty: Automated telemetry cannot physically verify mechanical or board-level hardware defects.',
      isAdvisoryOnly: true,
    }
  }

  return {
    evaluatedAt: now,
    confidence: t.applicationFailureCount > 0 || t.serviceStatus !== 'healthy' ? 'high' : 'moderate',
    processingState: requestedState ?? 'Completed',
    suggestedCause:
      t.errorEventSummary ??
      'Software runtime regression, application dependency drift, or service configuration fault.',
    workflowSummary,
    evidence: [
      `OS environment: ${computer.osName} ${computer.osVersion}.`,
      `Simulated telemetry: CPU ${t.cpuUsagePercent ?? '--'}%, RAM ${t.memoryUsagePercent ?? '--'}%, Disk ${t.diskUsagePercent ?? '--'}%.`,
      `Service status: ${t.serviceStatus} · App failures recorded: ${t.applicationFailureCount}.`,
    ],
    suggestedSteps: [
      'Review application startup logs and compare package baseline against the lab golden image.',
      'Obtain direct Software Approval (Super Admin, Lab Technician, or Faculty) before executing remediation.',
    ],
    summary: 'Rule-based advisory software diagnosis generated from simulated system telemetry.',
    requiresHardwareInspection: false,
    uncertaintyNote:
      t.applicationFailureCount === 0 && t.serviceStatus === 'healthy'
        ? 'Moderate certainty: no active system crash counter recorded at snapshot time.'
        : undefined,
    isAdvisoryOnly: true,
  }
}

export function detectAbnormalConditionsForComputer(
  computer: ComputerRecord,
  thresholds: DetectionThresholds,
): DetectedFaultRuleMatch[] {
  const matches: DetectedFaultRuleMatch[] = []
  const t = computer.telemetry

  // 1. Hardware: Offline workstation or disconnected link
  if (computer.status === 'offline' || t.networkStatus === 'disconnected') {
    matches.push({
      ruleId: 'HW_OFFLINE_FAILURE',
      category: 'hardware',
      priority: 'high',
      title: 'Workstation unreachable / Ethernet carrier lost',
      observedCondition: `Status=${computer.status}, Network=${t.networkStatus}`,
      description: `Monitoring scan detected lost connectivity on ${computer.id} (${computer.seatLabel}). Suspected physical cable drop, switch port fault, or power interruption.`,
      evidence: [
        `Simulated heartbeat state: ${t.lastHeartbeatLabel}.`,
        `Network link reports "${t.networkStatus}" on subnet IP ${computer.ipAddress}.`,
        t.errorEventSummary
          ? `Last recorded event: ${t.errorEventSummary}.`
          : 'No active telemetry packets received during scan.',
      ],
      suggestedCause:
        'Suspected physical RJ45 patch lead disconnection, PSU fault, or OS boot halt (requires physical check).',
      suspectedFault: `Suspected physical network drop or power fault at ${computer.seatLabel}`,
      suggestedSteps: [
        `Inspect power LED and Ethernet link indicator at ${computer.seatLabel}.`,
        'Check patch cable latch, wall jack, and access switch port link state.',
      ],
      confidence: 'insufficient',
      insufficientEvidenceReason: 'Offline host cannot transmit remote OS telemetry.',
      uncertaintyNote:
        'Uncertainty: workstation unreachable — physical check required to distinguish cable, PSU, or boot failure.',
    })
  }

  // 2. Hardware: Sensor warning (thermal / fan / SMART)
  if (t.hardwareSensorWarning) {
    matches.push({
      ruleId: 'HW_SENSOR_WARNING',
      category: 'hardware',
      priority: computer.status === 'maintenance' ? 'medium' : 'high',
      title: 'Hardware thermal / sensor threshold anomaly',
      observedCondition: `Sensor alert: ${t.hardwareSensorWarning}`,
      description: `Monitoring agent detected abnormal hardware sensor indicator on ${computer.id}: ${t.hardwareSensorWarning}.`,
      evidence: [
        `Sensor alert payload: ${t.hardwareSensorWarning}.`,
        `Simulated CPU utilization: ${t.cpuUsagePercent ?? '--'}% on ${computer.processor}.`,
      ],
      suggestedCause:
        'Suspected cooling fan wear, dust obstruction, or thermal interface degradation (not physically verified).',
      suspectedFault: `Suspected hardware sensor fault (${t.hardwareSensorWarning})`,
      suggestedSteps: [
        `Perform physical chassis inspection and clean intake filters on ${computer.id}.`,
        'Inspect GPU/CPU fan RPM physically and record findings.',
      ],
      confidence: 'moderate',
      uncertaintyNote:
        'Uncertainty: sensor readings indicate anomaly but require hands-on inspection to verify hardware defect.',
    })
  }

  // Only inspect OS/app telemetry further if online or partial metrics are populated
  // 3. Software: Critically high RAM utilization
  if (
    t.memoryUsagePercent !== null &&
    t.memoryUsagePercent >= thresholds.ramCriticalThresholdPercent
  ) {
    matches.push({
      ruleId: 'SW_HIGH_RAM',
      category: 'software',
      priority: t.memoryUsagePercent >= 92 ? 'high' : 'medium',
      title: 'Critical memory utilization / process leak',
      observedCondition: `RAM utilization ${t.memoryUsagePercent}% (threshold ${thresholds.ramCriticalThresholdPercent}%)`,
      description: `Monitoring detected sustained high memory usage (${t.memoryUsagePercent}%) risking out-of-memory application crashes.`,
      evidence: [
        `Simulated RAM utilization at ${t.memoryUsagePercent}% (threshold >= ${thresholds.ramCriticalThresholdPercent}%).`,
        `Installed memory capacity: ${computer.ram} on ${computer.osName} ${computer.osVersion}.`,
      ],
      suggestedCause:
        'Runaway background VM, container leak, or unclosed IDE session holding excessive RAM.',
      suggestedSteps: [
        'Inspect top memory-consuming user processes and stale container sessions.',
        'Approve controlled cleanup of stale lab runtime caches and verify RAM stabilization.',
      ],
      confidence: 'high',
    })
  }

  // 4. Software: Low available disk capacity
  if (
    t.diskUsagePercent !== null &&
    t.diskUsagePercent >= thresholds.diskCriticalThresholdPercent
  ) {
    matches.push({
      ruleId: 'SW_LOW_DISK',
      category: 'software',
      priority: 'high',
      title: 'Low available system disk space',
      observedCondition: `Disk utilization ${t.diskUsagePercent}% (threshold ${thresholds.diskCriticalThresholdPercent}%)`,
      description: `Workstation storage is at ${t.diskUsagePercent}% capacity, approaching critical exhaustion.`,
      evidence: [
        `Simulated disk utilization: ${t.diskUsagePercent}% on ${computer.storage}.`,
        `Remaining free capacity below ${100 - thresholds.diskCriticalThresholdPercent}% safety threshold.`,
      ],
      suggestedCause: 'Accumulated temporary build artifacts, VM snapshots, or oversized package caches.',
      suggestedSteps: [
        'Audit oversized scratch directories, Docker image caches, and temp logs.',
        'Approve scheduled storage cache cleanup workflow.',
      ],
      confidence: 'high',
    })
  }

  // 5. Software: Repeated application failures / startup crashes
  if (t.applicationFailureCount >= thresholds.appFailureCountThreshold) {
    matches.push({
      ruleId: 'SW_APP_CRASH_LOOP',
      category: 'software',
      priority: 'high',
      title: t.errorEventSummary?.toLowerCase().includes('driver')
        ? 'Display driver crash during VM / IDE launch'
        : 'Application startup failure in lab runtime',
      observedCondition: `${t.applicationFailureCount} application crash/startup failures (threshold ${thresholds.appFailureCountThreshold})`,
      description: `Detected ${t.applicationFailureCount} repeated application failure events on ${computer.id}.${t.errorEventSummary ? ` Indicator: ${t.errorEventSummary}.` : ''}`,
      evidence: [
        `Application failure counter: ${t.applicationFailureCount} events in current window.`,
        t.errorEventSummary
          ? `Event indicator: ${t.errorEventSummary}.`
          : `Affected environment: ${computer.osName} ${computer.osVersion}.`,
      ],
      suggestedCause:
        t.errorEventSummary ??
        'Corrupted user config profile, runtime library mismatch, or display driver drift from lab baseline.',
      suggestedSteps: [
        'Compare installed lab package/driver version against validated golden baseline.',
        'Approve baseline runtime rollback / cache reset once verified.',
      ],
      confidence: 'high',
    })
  }

  // 6. Software: System service crash / degraded state
  if (t.serviceStatus === 'crashed' || t.serviceStatus === 'degraded') {
    matches.push({
      ruleId: 'SW_SERVICE_CRASH',
      category: 'software',
      priority: t.serviceStatus === 'crashed' ? 'high' : 'medium',
      title: `System service ${t.serviceStatus} on workstation`,
      observedCondition: `Service status=${t.serviceStatus}`,
      description: `Monitoring detected core laboratory service state "${t.serviceStatus}" on ${computer.id}.`,
      evidence: [
        `Simulated service supervisor state: ${t.serviceStatus}.`,
        t.errorEventSummary
          ? `Event detail: ${t.errorEventSummary}.`
          : `OS environment: ${computer.osName} ${computer.osVersion}.`,
      ],
      suggestedCause: 'Unexpected daemon exit, port conflict, or stale lockfile preventing service recovery.',
      suggestedSteps: [
        'Inspect local service journal logs for exit status and port binding errors.',
        'Approve service configuration reset / daemon restart.',
      ],
      confidence: t.serviceStatus === 'crashed' ? 'high' : 'moderate',
    })
  }

  // 7. Software: Sustained high CPU utilization
  if (
    t.cpuUsagePercent !== null &&
    t.cpuUsagePercent >= thresholds.cpuHighThresholdPercent
  ) {
    matches.push({
      ruleId: 'SW_HIGH_CPU',
      category: 'software',
      priority: 'medium',
      title: 'Sustained high CPU load detected',
      observedCondition: `CPU utilization ${t.cpuUsagePercent}% (threshold ${thresholds.cpuHighThresholdPercent}%)`,
      description: `Workstation CPU utilization reached ${t.cpuUsagePercent}%, indicating possible hung worker thread.`,
      evidence: [
        `Simulated CPU usage: ${t.cpuUsagePercent}% on ${computer.processor}.`,
        `Network status: ${t.networkStatus} · Service status: ${t.serviceStatus}.`,
      ],
      suggestedCause: 'Stuck compiler/training subprocess or infinite polling thread consuming compute cores.',
      suggestedSteps: [
        'Inspect active process tree and identify orphaned compute threads.',
        'Approve process cleanup and verify CPU returns to nominal range.',
      ],
      confidence: 'moderate',
    })
  }

  return matches
}

export function findActiveDuplicateDetection(
  existingIssues: readonly IssueRecord[],
  computerId: string,
  ruleId: string,
  title: string,
): IssueRecord | undefined {
  const normTitle = title.trim().toLowerCase()
  return existingIssues.find(
    (issue) =>
      issue.status !== 'resolved' &&
      issue.computerId === computerId &&
      (issue.detectionRuleId === ruleId ||
        issue.title.trim().toLowerCase() === normTitle),
  )
}

export function formatLocalTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}
