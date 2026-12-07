import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  RefreshCwIcon,
} from '../components/icons/DashboardIcons'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/Card'
import { PageContainer } from '../components/ui/PageContainer'
import { SectionHeader } from '../components/ui/SectionHeader'
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  SimulatedDataBanner,
} from '../components/ui/WorkspaceStateNotice'
import { useAuth } from '../context/useAuth'
import { useLabData } from '../context/useLabData'
import { canRoleApproveIssueCategory } from '../services/labApiService'
import { formatCategoryLabel, formatSourceLabel } from '../services/notificationService'
import type {
  ApprovedRole,
  DiagnosticConfidence,
  DiagnosticProcessingState,
  IssueCategory,
  IssuePriority,
  IssueRecord,
  IssueSource,
  IssueStatus,
  PhysicalInspectionStatus,
  SoftwareApprovalStatus,
} from '../types/labContract'
import type { RoleId } from '../types/navigation'
import { resolveTechnicianAssignedLabId } from '../utils/technicianAssignment'

interface IssueSolutionPageProps {
  roleId: RoleId
}

const ROLE_LABELS: Record<RoleId, ApprovedRole> = {
  'super-admin': 'Super Admin',
  'lab-technician': 'Lab Technician',
  faculty: 'Faculty',
}

const PRIORITY_STYLES: Record<IssuePriority, string> = {
  high: 'bg-[#DC4545]/10 text-[#DC4545]',
  medium: 'bg-[#F59E0B]/15 text-[#B45309]',
  low: 'bg-slate-100 text-[#64748B]',
}

const CATEGORY_STYLES: Record<IssueCategory, string> = {
  hardware: 'bg-[#123F68]/10 text-[#123F68]',
  software: 'bg-[#E6F7F8] text-[#0D9EAA]',
}

const SOURCE_STYLES: Record<IssueSource, string> = {
  AI_DETECTED: 'bg-[#0D9EAA] text-white',
  USER_REPORTED: 'bg-slate-200 text-[#183153]',
}

const STATUS_STYLES: Record<IssueStatus, { label: string; className: string }> = {
  open: { label: 'Open', className: 'bg-[#DC4545]/10 text-[#DC4545]' },
  assigned: { label: 'Assigned', className: 'bg-slate-100 text-[#183153]' },
  in_progress: { label: 'In Progress', className: 'bg-[#E6F7F8] text-[#0D9EAA]' },
  resolved: { label: 'Resolved', className: 'bg-[#16A36A]/12 text-[#16A36A]' },
}

const CONFIDENCE_STYLES: Record<
  DiagnosticConfidence,
  { label: string; className: string }
> = {
  high: { label: 'High Confidence', className: 'bg-[#16A36A]/12 text-[#16A36A]' },
  moderate: { label: 'Moderate Confidence', className: 'bg-[#E6F7F8] text-[#123F68]' },
  insufficient: {
    label: 'Insufficient Evidence',
    className: 'bg-[#F59E0B]/15 text-[#B45309]',
  },
}

const SOFTWARE_APPROVAL_STYLES: Record<
  SoftwareApprovalStatus,
  { label: string; className: string }
> = {
  pending: { label: 'Pending Approval', className: 'bg-[#F59E0B]/15 text-[#B45309]' },
  approved: { label: 'Approved (Ready for Repair)', className: 'bg-[#16A36A]/12 text-[#16A36A]' },
  rejected: { label: 'Rejected (Preserved)', className: 'bg-[#DC4545]/10 text-[#DC4545]' },
}

const DIAGNOSTIC_STATES: readonly DiagnosticProcessingState[] = [
  'Queued',
  'Running',
  'Completed',
  'Failed',
  'Unavailable',
  'Executing',
  'Verified',
]

const PHYSICAL_INSPECTION_STATUSES: readonly PhysicalInspectionStatus[] = [
  'Not Started',
  'Inspection Scheduled',
  'In Progress',
  'Physical Fault Confirmed',
  'Hardware Verified Physically',
  'Parts Replacement Needed',
]

const LIFECYCLE_STEPS: readonly { status: IssueStatus; label: string }[] = [
  { status: 'open', label: 'Detected / Logged' },
  { status: 'assigned', label: 'Assigned' },
  { status: 'in_progress', label: 'In Progress' },
  { status: 'resolved', label: 'Resolved' },
]

export function IssueSolutionPage({ roleId }: IssueSolutionPageProps) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const prefilledComputerId = searchParams.get('computerId') ?? ''
  const urlIssueId = searchParams.get('issueId') ?? ''
  const groupedIdsRaw = searchParams.get('groupedIds') ?? ''
  const groupedIssueIds = useMemo(
    () =>
      groupedIdsRaw
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean),
    [groupedIdsRaw],
  )
  const shouldOpenReport =
    searchParams.get('action') === 'report' || Boolean(prefilledComputerId)

  const { session } = useAuth()
  const {
    dataset,
    isLoading,
    isMutating,
    error,
    refreshDataset,
    runMonitoringCycle,
    simulateAbnormalCondition,
    createIssue,
    updateIssueStatus,
    assignIssue,
    runRuleDiagnostic,
    updateDiagnosticState,
    verifySoftwareIssue,
    decideSoftwareIssue,
    updatePhysicalInspection,
    clearError,
  } = useLabData()

  const roleLabel = ROLE_LABELS[roleId]
  const actorName =
    (session?.roleId === roleId ? session.displayName : undefined) ??
    (roleId === 'faculty'
      ? 'Dr. M. Rao'
      : roleId === 'lab-technician'
        ? 'R. Nair'
        : 'A. Sharma')

  const isFaculty = roleId === 'faculty'
  const assignedLabId =
    roleId === 'lab-technician'
      ? resolveTechnicianAssignedLabId(
          session,
          actorName,
          dataset?.users ?? [],
          dataset?.labs ?? [],
        )
      : undefined

  // Default primary view: AI-Detected Issues (or All if explicit deep-link issue/group requested)
  const [viewTab, setViewTab] = useState<
    'issues' | 'software-approvals' | 'detection-history'
  >('issues')
  const [sourceFilter, setSourceFilter] = useState<
    'AI_DETECTED' | 'ALL' | 'USER_REPORTED'
  >(urlIssueId || groupedIssueIds.length > 0 ? 'ALL' : 'AI_DETECTED')
  const [reportFormToggle, setReportFormToggle] = useState<boolean | null>(null)
  const showReportForm = reportFormToggle ?? shouldOpenReport

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'pending_approval' | IssueStatus
  >('all')
  const [categoryFilter, setCategoryFilter] = useState<'all' | IssueCategory>('all')
  const [selectedIssueIdOverride, setSelectedIssueIdOverride] = useState<string | null>(
    null,
  )
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null)

  // Supplementary Manual Reporting form state
  const [reportComputerOverride, setReportComputerOverride] = useState('')
  const reportComputerId =
    reportComputerOverride || prefilledComputerId || dataset?.computers[0]?.id || ''
  const [reportTitle, setReportTitle] = useState('')
  const [reportDescription, setReportDescription] = useState('')
  const [reportCategory, setReportCategory] = useState<IssueCategory>('software')
  const [reportPriority, setReportPriority] = useState<IssuePriority>('medium')
  const [reportReporterName, setReportReporterName] = useState(actorName)

  const [decisionNote, setDecisionNote] = useState('')
  const [inspectionDraftStatus, setInspectionDraftStatus] = useState<
    Record<string, PhysicalInspectionStatus>
  >({})
  const [inspectionDraftFindings, setInspectionDraftFindings] = useState<
    Record<string, string>
  >({})

  const groupedIdSet = useMemo(() => new Set(groupedIssueIds), [groupedIssueIds])

  const filteredIssues = useMemo(() => {
    if (!dataset) return []
    const q = searchQuery.trim().toLowerCase()
    return dataset.issues.filter((issue) => {
      if (groupedIdSet.size > 0 && !groupedIdSet.has(issue.id)) return false
      if (sourceFilter !== 'ALL' && issue.source !== sourceFilter) return false
      if (categoryFilter !== 'all' && issue.category !== categoryFilter) return false
      if (statusFilter === 'pending_approval') {
        if (
          issue.category !== 'software' ||
          (issue.softwareApproval?.status ?? 'pending') !== 'pending'
        ) {
          return false
        }
      } else if (statusFilter !== 'all' && issue.status !== statusFilter) {
        return false
      }
      if (!q) return true
      return (
        issue.computerId.toLowerCase().includes(q) ||
        issue.labName.toLowerCase().includes(q) ||
        issue.title.toLowerCase().includes(q) ||
        issue.description.toLowerCase().includes(q) ||
        (issue.observedCondition?.toLowerCase().includes(q) ?? false)
      )
    })
  }, [
    categoryFilter,
    dataset,
    groupedIdSet,
    searchQuery,
    sourceFilter,
    statusFilter,
  ])

  const selectedIssue: IssueRecord | null = useMemo(() => {
    if (!dataset) return null
    const preferredId = selectedIssueIdOverride || urlIssueId
    if (preferredId) {
      const found = dataset.issues.find((item) => item.id === preferredId)
      if (found) return found
    }
    return filteredIssues[0] ?? null
  }, [dataset, filteredIssues, selectedIssueIdOverride, urlIssueId])

  const softwareIssues = useMemo(() => {
    if (!dataset) return []
    return dataset.issues.filter((item) => item.category === 'software')
  }, [dataset])

  const counts = useMemo(() => {
    const all = dataset?.issues ?? []
    return {
      all: all.length,
      aiDetected: all.filter((i) => i.source === 'AI_DETECTED').length,
      userReported: all.filter((i) => i.source === 'USER_REPORTED').length,
      detections: dataset?.detectionHistory.length ?? 0,
    }
  }, [dataset])

  const technicians = useMemo(() => {
    if (!dataset) return []
    return dataset.users.filter((u) => u.role === 'Lab Technician' && u.isActive)
  }, [dataset])

  const handleRunMonitoringScan = async () => {
    const ok = await runMonitoringCycle('manual_scan', actorName)
    if (ok) {
      setViewTab('issues')
      setSourceFilter('AI_DETECTED')
      setFeedbackMessage(
        'Monitoring scan executed cleanly: AI_DETECTED issues checked and active duplicates skipped.',
      )
    }
  }

  const handleSimulateFault = async (preset: 'software_fault' | 'hardware_fault') => {
    const ok = await simulateAbnormalCondition(preset, actorName, assignedLabId)
    if (ok) {
      setViewTab('issues')
      setSourceFilter('AI_DETECTED')
      setSelectedIssueIdOverride(null)
      setFeedbackMessage(
        preset === 'software_fault'
          ? 'Simulated software telemetry abnormality created an AI_DETECTED issue and rule-based diagnosis.'
          : 'Simulated hardware sensor abnormality created an AI_DETECTED alert routed to Lab Technician and Super Admin.',
      )
    }
  }

  const handleSubmitManualIssue = async (event: FormEvent) => {
    event.preventDefault()
    if (!reportComputerId || !reportTitle.trim() || !reportDescription.trim()) return
    const ok = await createIssue({
      computerId: reportComputerId,
      title: reportTitle,
      description: reportDescription,
      category: reportCategory,
      priority: reportPriority,
      reportedByRole: roleLabel,
      reportedByName: reportReporterName,
    })
    if (ok) {
      setReportTitle('')
      setReportDescription('')
      setReportFormToggle(false)
      setSourceFilter('ALL')
      setSelectedIssueIdOverride(null)
      setFeedbackMessage(
        `Submitted supplementary USER_REPORTED ${formatCategoryLabel(reportCategory)}; rule-based diagnostic engine automatically evaluated evidence.`,
      )
    }
  }

  const handleRunDiagnostics = async (issue: IssueRecord) => {
    await updateDiagnosticState(issue.id, 'Queued', roleLabel, actorName)
    await updateDiagnosticState(issue.id, 'Running', roleLabel, actorName)
    const ok = await runRuleDiagnostic(issue.id, roleLabel, actorName)
    if (ok) {
      setFeedbackMessage(
        `Re-evaluated rule-based advisory diagnostics for ${issue.computerId}.`,
      )
    }
  }

  const handleSoftwareDecision = async (
    issue: IssueRecord,
    decision: 'approved' | 'rejected',
  ) => {
    const ok = await decideSoftwareIssue({
      issueId: issue.id,
      decision,
      decisionNote,
      actorRole: roleLabel,
      decidedByName: actorName,
    })
    if (ok) {
      setDecisionNote('')
      setFeedbackMessage(
        decision === 'approved'
          ? `Software Issue on ${issue.computerId} approved by ${roleLabel} (${actorName}); authorized next repair stage.`
          : `Software Issue on ${issue.computerId} rejected by ${roleLabel} (${actorName}) and preserved for further investigation.`,
      )
    }
  }

  const handleCompleteSoftwareRemediation = async (issue: IssueRecord) => {
    const result = await verifySoftwareIssue(issue.id, roleLabel, actorName)
    if (result.ok) {
      setFeedbackMessage(
        `${result.summary} ${issue.computerId} is resolved. No remote repair was executed.`,
      )
    } else if (result.outcome) {
      setFeedbackMessage(`${result.summary} ${issue.computerId} remains unresolved; review the verification evidence.`)
    }
  }

  const handleSaveInspection = async (issue: IssueRecord) => {
    const nextStatus =
      inspectionDraftStatus[issue.id] ??
      issue.physicalInspection?.status ??
      'In Progress'
    const nextFindings =
      inspectionDraftFindings[issue.id] ??
      issue.physicalInspection?.findings ??
      ''
    const ok = await updatePhysicalInspection({
      issueId: issue.id,
      inspectionStatus: nextStatus,
      findings: nextFindings,
      actorRole: roleLabel,
      actorName,
    })
    if (ok) {
      setFeedbackMessage(
        `Physical inspection updated to "${nextStatus}" on ${issue.computerId} Hardware Issue and logged in Audit Logs.`,
      )
    }
  }

  if (isLoading && !dataset) {
    return (
      <PageContainer>
        <LoadingState label="Loading INFRAMIND AI detection and diagnosis workflows..." />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <SectionHeader
        eyebrow={`INFRAMIND AI · ${roleLabel}`}
        title="Issue & Solution"
        description="Primary AI-detected computer faults, rule-based diagnostic evidence, direct Software approvals, and Hardware physical inspections."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {!isFaculty ? (
              <>
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => void handleSimulateFault('software_fault')}
                  className="ui-control cursor-pointer border border-[#E2EAF3] bg-white px-2.5 text-[length:var(--font-xs)] font-medium text-[#183153] hover:bg-[#F3F7FC]"
                >
                  Simulate Software Fault
                </button>
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => void handleSimulateFault('hardware_fault')}
                  className="ui-control cursor-pointer border border-[#E2EAF3] bg-white px-2.5 text-[length:var(--font-xs)] font-medium text-[#183153] hover:bg-[#F3F7FC]"
                >
                  Simulate Hardware Fault
                </button>
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => void handleRunMonitoringScan()}
                  className="ui-control inline-flex cursor-pointer items-center gap-1.5 bg-[#0D9EAA] px-3 text-[length:var(--font-xs)] font-semibold text-white hover:bg-[#0A848F]"
                >
                  <RefreshCwIcon className="h-3.5 w-3.5" />
                  <span>Run Monitoring Scan</span>
                </button>
              </>
            ) : null}

            <button
              type="button"
              onClick={() => setReportFormToggle(!showReportForm)}
              className="ui-control cursor-pointer border border-[#E2EAF3] bg-white px-3 text-[length:var(--font-xs)] font-medium text-[#183153] hover:bg-[#F3F7FC]"
            >
              {showReportForm ? 'Close Manual Report' : 'Report Issue (Manual)'}
            </button>
          </div>
        }
      />

      <SimulatedDataBanner context="Primary faults are generated by simulated Monitoring & Detection rules (AI_DETECTED); manual reports (USER_REPORTED) are supplementary and evaluated by the same rule-based diagnostic engine." />

      {error ? (
        <ErrorBanner
          message={error}
          onRetry={() => void refreshDataset()}
          onDismiss={clearError}
        />
      ) : null}

      {feedbackMessage ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#16A36A]/30 bg-[#16A36A]/10 px-4 py-3 text-xs font-medium text-[#16A36A]">
          <div className="flex items-center gap-2">
            <CheckCircleIcon className="h-4 w-4 shrink-0" />
            <span>{feedbackMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            className="cursor-pointer hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Top Navigation & Source Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap rounded-lg border border-[#E2EAF3] bg-white p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setViewTab('issues')
              setSourceFilter('AI_DETECTED')
            }}
            className={`cursor-pointer rounded-md px-3 py-1.5 ${
              viewTab === 'issues' && sourceFilter === 'AI_DETECTED'
                ? 'bg-[#0D9EAA] font-semibold text-white'
                : 'text-[#64748B] hover:text-[#183153]'
            }`}
          >
            AI Detected ({counts.aiDetected})
          </button>
          <button
            type="button"
            onClick={() => {
              setViewTab('issues')
              setSourceFilter('ALL')
            }}
            className={`cursor-pointer rounded-md px-3 py-1.5 ${
              viewTab === 'issues' && sourceFilter === 'ALL'
                ? 'bg-[#0D9EAA] font-semibold text-white'
                : 'text-[#64748B] hover:text-[#183153]'
            }`}
          >
            All Issues ({counts.all})
          </button>
          <button
            type="button"
            onClick={() => {
              setViewTab('issues')
              setSourceFilter('USER_REPORTED')
            }}
            className={`cursor-pointer rounded-md px-3 py-1.5 ${
              viewTab === 'issues' && sourceFilter === 'USER_REPORTED'
                ? 'bg-[#0D9EAA] font-semibold text-white'
                : 'text-[#64748B] hover:text-[#183153]'
            }`}
          >
            User Reported ({counts.userReported})
          </button>
          <button
            type="button"
            onClick={() => setViewTab('software-approvals')}
            className={`cursor-pointer rounded-md px-3 py-1.5 ${
              viewTab === 'software-approvals'
                ? 'bg-[#123F68] font-semibold text-white'
                : 'text-[#64748B] hover:text-[#183153]'
            }`}
          >
            Software Approvals ({softwareIssues.length})
          </button>
          <button
            type="button"
            onClick={() => setViewTab('detection-history')}
            className={`cursor-pointer rounded-md px-3 py-1.5 ${
              viewTab === 'detection-history'
                ? 'bg-[#123F68] font-semibold text-white'
                : 'text-[#64748B] hover:text-[#183153]'
            }`}
          >
            Detection History ({counts.detections})
          </button>
        </div>
      </div>

      {groupedIssueIds.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0D9EAA]/35 bg-[#E6F7F8]/60 px-4 py-3 text-xs text-[#123F68]">
          <span>
            <strong>Grouped Notification View ({filteredIssues.length} Individual Issues):</strong>{' '}
            Each issue retains its own computer record, diagnostics, and independent decision.
          </span>
          <button
            type="button"
            onClick={() => navigate(`/${roleId}/issue-solution`)}
            className="cursor-pointer rounded-md border border-[#E2EAF3] bg-white px-2.5 py-1 font-medium text-[#183153] hover:bg-[#F3F7FC]"
          >
            Show all issues
          </button>
        </div>
      ) : null}

      {/* Supplementary Manual Report Form (USER_REPORTED) */}
      {showReportForm ? (
        <Card>
          <CardHeader>
            <CardTitle>Report Issue Manually — Supplementary ({roleLabel})</CardTitle>
            <CardDescription>
              Use this form only for staff-observed problems not yet flagged by telemetry. Manual submissions are marked <strong>USER_REPORTED</strong> and evaluated immediately by the diagnostic engine.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleSubmitManualIssue(e)} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label
                    htmlFor="report-computer"
                    className="block text-xs font-medium text-[#183153]"
                  >
                    Workstation
                  </label>
                  <select
                    id="report-computer"
                    value={reportComputerId}
                    onChange={(e) => setReportComputerOverride(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-sm text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                  >
                    {dataset?.computers.map((computer) => (
                      <option key={computer.id} value={computer.id}>
                        {computer.id} — {computer.labName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="report-category"
                    className="block text-xs font-medium text-[#183153]"
                  >
                    Issue Category
                  </label>
                  <select
                    id="report-category"
                    value={reportCategory}
                    onChange={(e) => setReportCategory(e.target.value as IssueCategory)}
                    className="mt-1 w-full rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-sm text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                  >
                    <option value="software">Software Issue</option>
                    <option value="hardware">Hardware Issue</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="report-priority"
                    className="block text-xs font-medium text-[#183153]"
                  >
                    Priority
                  </label>
                  <select
                    id="report-priority"
                    value={reportPriority}
                    onChange={(e) => setReportPriority(e.target.value as IssuePriority)}
                    className="mt-1 w-full rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-sm text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="report-name"
                    className="block text-xs font-medium text-[#183153]"
                  >
                    Reporter Name ({roleLabel})
                  </label>
                  <input
                    id="report-name"
                    type="text"
                    value={reportReporterName}
                    onChange={(e) => setReportReporterName(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-sm text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="report-title"
                  className="block text-xs font-medium text-[#183153]"
                >
                  Issue Summary
                </label>
                <input
                  id="report-title"
                  type="text"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  required
                  placeholder="e.g., Application startup failure or Physical keyboard dock faulty"
                  className="mt-1 w-full rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-sm text-[#183153] placeholder:text-[#64748B]/70 focus:border-[#0D9EAA] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="report-description"
                  className="block text-xs font-medium text-[#183153]"
                >
                  Observed Symptoms &amp; Context
                </label>
                <textarea
                  id="report-description"
                  rows={3}
                  value={reportDescription}
                  onChange={(e) => setReportDescription(e.target.value)}
                  required
                  placeholder="Describe what you observed, when it occurred, and visible error messages..."
                  className="mt-1 w-full rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-sm text-[#183153] placeholder:text-[#64748B]/70 focus:border-[#0D9EAA] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[#64748B]">
                  Source will be recorded as <strong>USER_REPORTED</strong> and automatically evaluated by the advisory diagnostic engine.
                </p>
                <button
                  type="submit"
                  disabled={isMutating}
                  className="ui-control cursor-pointer bg-[#123F68] px-4 text-xs font-semibold text-white hover:bg-[#0E3355] disabled:opacity-60"
                >
                  {isMutating ? 'Submitting...' : 'Submit Manual Report'}
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Separate Detection History Tab */}
      {viewTab === 'detection-history' ? (
        <Card>
          <CardHeader>
            <CardTitle>AI Monitoring &amp; Detection History</CardTitle>
            <CardDescription>
              Log of automated and demo monitoring scans kept separate from manual user reports.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {!dataset || dataset.detectionHistory.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No monitoring runs recorded"
                  description="Run a monitoring scan to log telemetry inspection results."
                />
              </div>
            ) : (
              <div className="ui-table-wrap">
                <table className="w-full min-w-[580px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#E2EAF3] bg-[#F8FBFF] font-semibold uppercase tracking-wider text-[#64748B]">
                      <th className="ui-table-th">Scan Time</th>
                      <th className="ui-table-th">Trigger</th>
                      <th className="ui-table-th">Scanned / Found</th>
                      <th className="ui-table-th">New / Skipped</th>
                      <th className="ui-table-th">Summary</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2EAF3]">
                    {dataset.detectionHistory.map((run) => (
                      <tr key={run.id}>
                        <td className="ui-table-td whitespace-nowrap text-xs text-[#64748B]">
                          {run.runAt}
                        </td>
                        <td className="ui-table-td whitespace-nowrap">
                          <span className="rounded bg-[#E6F7F8] px-2 py-0.5 text-[11px] font-semibold text-[#123F68]">
                            {run.triggerSource.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="ui-table-td whitespace-nowrap text-xs text-[#183153]">
                          {run.computersScanned} PCs · {run.abnormalitiesFound} abnormal
                        </td>
                        <td className="ui-table-td whitespace-nowrap text-xs">
                          <span className="font-semibold text-[#16A36A]">
                            +{run.newIssuesCreated} AI_DETECTED
                          </span>{' '}
                          ·{' '}
                          <span className="text-[#64748B]">
                            {run.duplicatesSkipped} dup skipped
                          </span>
                        </td>
                        <td className="ui-table-td text-xs text-[#183153]">
                          {run.summary}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      ) : viewTab === 'software-approvals' ? (
        /* Direct Software Approvals Tab (All 3 Roles; Software Issues ONLY) */
        <Card>
          <CardHeader>
            <CardTitle>Software Issue Direct Approvals &amp; Decision History</CardTitle>
            <CardDescription>
              Super Admin, Lab Technician, and Faculty all have direct single-decision Approve or Reject authority for Software Issues. Approval authorizes the next repair stage; it does not mean remediation is already executed.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {softwareIssues.length === 0 ? (
              <EmptyState
                title="No Software Issues recorded"
                description="AI-detected or user-reported Software Issues appear here."
              />
            ) : (
              softwareIssues.map((issue) => {
                const approval = issue.softwareApproval ?? { status: 'pending' as const }
                const badge = SOFTWARE_APPROVAL_STYLES[approval.status]
                const canDecide =
                  approval.status === 'pending' &&
                  canRoleApproveIssueCategory(roleLabel, issue.category)

                return (
                  <div
                    key={issue.id}
                    data-software-card={issue.id}
                    className="rounded-lg border border-[#E2EAF3] bg-[#F8FBFF] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#123F68]">
                          {issue.computerId}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-semibold ${SOURCE_STYLES[issue.source]}`}
                        >
                          {formatSourceLabel(issue.source)}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${CATEGORY_STYLES[issue.category]}`}
                        >
                          {formatCategoryLabel(issue.category)}
                        </span>
                        <span className="font-medium text-[#183153]">{issue.title}</span>
                        <span className="text-[#64748B]">({issue.labName})</span>
                      </div>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-[#64748B]">
                      {issue.diagnostic?.suggestedCause ?? issue.description}
                    </p>
                    <p className="mt-1 text-xs text-[#64748B]">
                      Source: {issue.source} · {issue.reportedAt} · Direct Approval: Super Admin, Lab Technician, or Faculty (one decision sufficient)
                    </p>

                    {approval.decidedByName ? (
                      <p className="mt-1.5 text-xs font-medium text-[#183153]">
                        Decision ({approval.status}) by {approval.decidedByName} (
                        {approval.decidedByRole}) on {approval.decidedAt}
                        {approval.status === 'rejected'
                          ? ' — Preserved for investigation (not resolved).'
                          : ` — ${approval.nextActionLabel ?? 'Authorized for remediation.'}`}
                      </p>
                    ) : null}

                    {approval.decisionNote ? (
                      <p className="mt-2 rounded-md bg-white px-3 py-2 text-xs text-[#183153] ring-1 ring-inset ring-[#E2EAF3]">
                        <span className="font-semibold">Decision Note:</span>{' '}
                        {approval.decisionNote}
                      </p>
                    ) : null}

                    {canDecide ? (
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#E2EAF3] pt-3">
                        <input
                          type="text"
                          value={decisionNote}
                          onChange={(e) => setDecisionNote(e.target.value)}
                          placeholder={`Optional ${roleLabel} decision note...`}
                          className="ui-control-sm min-w-0 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] sm:w-auto sm:flex-1"
                        />
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => void handleSoftwareDecision(issue, 'approved')}
                          className="cursor-pointer rounded-md bg-[#16A36A] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => void handleSoftwareDecision(issue, 'rejected')}
                          className="cursor-pointer rounded-md border border-[#DC4545]/30 bg-[#DC4545]/10 px-3 py-1.5 text-xs font-medium text-[#DC4545] hover:bg-[#DC4545]/15"
                        >
                          Reject
                        </button>
                      </div>
                    ) : null}
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>
      ) : (
        /* Main Issues Queue + Detailed Diagnostic & Workflow Inspector */
        <div className="ui-grid grid-cols-1 xl:grid-cols-12">
          {/* Left: Issue List */}
          <div className="space-y-4 xl:col-span-5">
            <Card>
              <CardContent className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search computer, lab..."
                  aria-label="Search issues"
                  className="w-full rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-xs text-[#183153] placeholder:text-[#64748B]/70 focus:border-[#0D9EAA] focus:outline-none"
                />
                <select
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as 'all' | IssueCategory)
                  }
                  aria-label="Filter by category"
                  className="w-full rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-xs text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                >
                  <option value="all">All categories</option>
                  <option value="software">Software Issue</option>
                  <option value="hardware">Hardware Issue</option>
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(
                      e.target.value as 'all' | 'pending_approval' | IssueStatus,
                    )
                  }
                  aria-label="Filter by issue status"
                  className="w-full rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-xs text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                >
                  <option value="all">All statuses</option>
                  <option value="pending_approval">Pending Approval</option>
                  <option value="open">Open</option>
                  <option value="assigned">Assigned</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle>
                    {sourceFilter === 'AI_DETECTED'
                      ? 'AI-Detected Issues'
                      : sourceFilter === 'USER_REPORTED'
                        ? 'User-Reported Issues'
                        : 'All Laboratory Issues'}
                  </CardTitle>
                  <CardDescription>
                    {sourceFilter === 'AI_DETECTED'
                      ? 'Autonomously generated from computer telemetry & monitoring rules.'
                      : sourceFilter === 'USER_REPORTED'
                        ? 'Supplementary issues manually submitted by authorized staff.'
                        : 'Combined AI_DETECTED and USER_REPORTED records with clear origin labels.'}
                  </CardDescription>
                </div>
                <span className="rounded-md bg-[#F3F7FC] px-2 py-0.5 text-xs font-medium text-[#64748B]">
                  {filteredIssues.length}
                </span>
              </CardHeader>
              <CardContent className="p-0 sm:p-0">
                {filteredIssues.length === 0 ? (
                  <div className="p-5">
                    <EmptyState
                      title="No issues match your filters"
                      description="Run a monitoring scan, change source tab, or clear filters."
                    />
                  </div>
                ) : (
                  <ul className="divide-y divide-[#E2EAF3]">
                    {filteredIssues.map((issue) => {
                      const isSelected = selectedIssue?.id === issue.id
                      const statusMeta = STATUS_STYLES[issue.status]
                      return (
                        <li key={issue.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedIssueIdOverride(issue.id)}
                            className={`w-full cursor-pointer px-5 py-3.5 text-left transition-colors ${
                              isSelected ? 'bg-[#E6F7F8]/55' : 'hover:bg-[#F3F7FC]'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono text-xs font-semibold text-[#123F68]">
                                  {issue.computerId}
                                </span>
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${SOURCE_STYLES[issue.source]}`}
                                >
                                  {formatSourceLabel(issue.source)}
                                </span>
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${CATEGORY_STYLES[issue.category]}`}
                                >
                                  {formatCategoryLabel(issue.category)}
                                </span>
                              </div>
                              <span
                                className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${statusMeta.className}`}
                              >
                                {statusMeta.label}
                              </span>
                            </div>
                            <p className="mt-1 text-sm font-medium text-[#183153]">
                              {issue.title}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                              <span>{issue.labName}</span>
                              <span
                                className={`rounded-full px-2 py-0.5 font-medium capitalize ${PRIORITY_STYLES[issue.priority]}`}
                              >
                                {issue.priority}
                              </span>
                            </div>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right: Complete AI-First Issue Details Inspector */}
          <div className="xl:col-span-7">
            {selectedIssue ? (
              <Card>
                <CardHeader className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#123F68]">
                        {selectedIssue.computerId}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold ${SOURCE_STYLES[selectedIssue.source]}`}
                      >
                        {formatSourceLabel(selectedIssue.source)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${CATEGORY_STYLES[selectedIssue.category]}`}
                      >
                        {formatCategoryLabel(selectedIssue.category)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${PRIORITY_STYLES[selectedIssue.priority]}`}
                      >
                        {selectedIssue.priority} priority
                      </span>
                    </div>
                    <CardTitle className="mt-1.5 text-base">
                      {selectedIssue.title}
                    </CardTitle>
                    <CardDescription>
                      {selectedIssue.labName} · Source:{' '}
                      <strong>{selectedIssue.source}</strong> ·{' '}
                      {selectedIssue.source === 'AI_DETECTED' ? 'Detected' : 'Reported'} at{' '}
                      {selectedIssue.detectedAt ?? selectedIssue.reportedAt} by{' '}
                      {selectedIssue.reportedByName}
                    </CardDescription>
                  </div>

                  <span
                    className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[selectedIssue.status].className}`}
                  >
                    {STATUS_STYLES[selectedIssue.status].label}
                  </span>
                </CardHeader>

                <CardContent className="space-y-6">
                  {/* Observed Condition & Description + Lifecycle Progress */}
                  <div className="space-y-3">
                    {selectedIssue.observedCondition ? (
                      <div className="rounded-lg border border-[#0D9EAA]/30 bg-[#E6F7F8]/40 px-3.5 py-2.5 text-xs text-[#123F68]">
                        <span className="font-semibold">Observed Abnormal Condition:</span>{' '}
                        {selectedIssue.observedCondition}
                      </div>
                    ) : null}

                    <p className="text-sm leading-6 text-[#183153]">
                      {selectedIssue.description}
                    </p>

                    <div className="rounded-lg border border-[#E2EAF3] bg-[#F8FBFF] p-3">
                      <p className="text-[length:var(--font-2xs)] font-semibold uppercase tracking-wider text-[#64748B]">
                        Resolution Tracking
                      </p>
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-1.5">
                        {LIFECYCLE_STEPS.map((step, idx) => {
                          const currentIndex = LIFECYCLE_STEPS.findIndex(
                            (s) => s.status === selectedIssue.status,
                          )
                          const isCompletedOrCurrent = idx <= currentIndex
                          return (
                            <div key={step.status} className="text-center">
                              <div
                                className={`h-1.5 rounded-full ${
                                  isCompletedOrCurrent ? 'bg-[#0D9EAA]' : 'bg-[#E2EAF3]'
                                }`}
                              />
                              <span
                                className={`mt-1 block text-[11px] font-medium ${
                                  isCompletedOrCurrent ? 'text-[#183153]' : 'text-[#64748B]'
                                }`}
                              >
                                {step.label}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Role-permitted Status & Assignment controls (Technician + Super Admin only) */}
                  {!isFaculty ? (
                    <div className="grid grid-cols-1 gap-4 rounded-lg border border-[#E2EAF3] bg-[#F8FBFF] p-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="issue-status-select"
                          className="block text-xs font-semibold text-[#183153]"
                        >
                          Update Issue Status
                        </label>
                        <select
                          id="issue-status-select"
                          value={selectedIssue.status}
                          disabled={isMutating}
                          onChange={(e) =>
                            void updateIssueStatus(
                              selectedIssue.id,
                              e.target.value as IssueStatus,
                              roleLabel,
                              actorName,
                            )
                          }
                          className="mt-1.5 w-full rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-xs font-medium text-[#183153]"
                        >
                          <option value="open">Open</option>
                          <option value="assigned">Assigned</option>
                          <option value="in_progress">In Progress</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </div>

                      <div className="flex flex-col justify-end">
                        {roleId === 'super-admin' ? (
                          <>
                            <label
                              htmlFor="issue-assignee-select"
                              className="block text-xs font-semibold text-[#183153]"
                            >
                              Assign Lab Technician
                            </label>
                            <select
                              id="issue-assignee-select"
                              value={selectedIssue.assignedToName ?? ''}
                              disabled={isMutating}
                              onChange={(e) => {
                                if (e.target.value) {
                                  void assignIssue(
                                    selectedIssue.id,
                                    e.target.value,
                                    roleLabel,
                                    actorName,
                                  )
                                }
                              }}
                              className="mt-1.5 w-full rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-xs font-medium text-[#183153]"
                            >
                              <option value="">Unassigned</option>
                              {technicians.map((tech) => (
                                <option key={tech.id} value={tech.name}>
                                  {tech.name}
                                </option>
                              ))}
                            </select>
                          </>
                        ) : (
                          <>
                            <p className="text-xs font-semibold text-[#183153]">
                              Assigned Technician
                            </p>
                            <p className="mt-1.5 rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-xs text-[#64748B]">
                              {selectedIssue.assignedToName ?? 'Unassigned'}
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                  ) : null}

                  {/* Evidence Collection, AI Diagnosis, Probable Cause, Confidence, Uncertainty & Suggested Solution */}
                  <div className="space-y-3 rounded-lg border border-[#E2EAF3] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-semibold text-[#183153]">
                          AI Diagnosis &amp; Collected Evidence (Rule-Based Prototype)
                        </h4>
                        <p className="text-xs text-[#64748B]">
                          Simulated diagnostic engine evaluation — advisory guidance only (not a trained ML model; does not execute remote repairs).
                        </p>
                      </div>

                      {!isFaculty ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() => void handleRunDiagnostics(selectedIssue)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E2EAF3] bg-white px-3 py-1.5 text-xs font-medium text-[#183153] hover:bg-[#F3F7FC] disabled:opacity-60"
                          >
                            <RefreshCwIcon className="h-3.5 w-3.5" />
                            <span>
                              {selectedIssue.diagnostic
                                ? 'Re-run Rule Diagnosis'
                                : 'Run Rule Diagnosis'}
                            </span>
                          </button>

                          {selectedIssue.diagnostic ? (
                            <select
                              aria-label="Simulated AI diagnostic processing state"
                              value={selectedIssue.diagnostic.processingState}
                              disabled={isMutating}
                              onChange={(e) =>
                                void updateDiagnosticState(
                                  selectedIssue.id,
                                  e.target.value as DiagnosticProcessingState,
                                  roleLabel,
                                  actorName,
                                )
                              }
                              className="rounded-lg border border-[#E2EAF3] bg-white px-2.5 py-1.5 text-xs font-medium text-[#123F68]"
                            >
                              {DIAGNOSTIC_STATES.map((stateLabel) => (
                                <option key={stateLabel} value={stateLabel}>
                                  State: {stateLabel} (Sim.)
                                </option>
                              ))}
                            </select>
                          ) : null}
                        </div>
                      ) : null}

                      {selectedIssue.verification ? (
                        <div className="rounded-md bg-white px-3 py-2.5 text-xs text-[#183153] ring-1 ring-inset ring-[#E2EAF3]">
                          <p className="font-semibold">Simulated verification: {selectedIssue.verification.outcome}</p>
                          <p className="mt-1 text-[#64748B]">{selectedIssue.verification.summary}</p>
                          <p className="mt-1 text-[#64748B]">Recorded by {selectedIssue.verification.verifiedByName} ({selectedIssue.verification.verifiedByRole}) · {selectedIssue.verification.verifiedAt}</p>
                        </div>
                      ) : null}
                    </div>

                    {selectedIssue.diagnostic ? (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#123F68]/10 px-2.5 py-0.5 text-xs font-semibold text-[#123F68]">
                            State: {selectedIssue.diagnostic.processingState} (Simulated)
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              CONFIDENCE_STYLES[selectedIssue.diagnostic.confidence]
                                .className
                            }`}
                          >
                            {
                              CONFIDENCE_STYLES[selectedIssue.diagnostic.confidence]
                                .label
                            }
                          </span>
                          {selectedIssue.diagnostic.requiresHardwareInspection ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
                              <AlertTriangleIcon className="h-3 w-3" />
                              Physical Inspection Required
                            </span>
                          ) : null}
                          <span className="text-[11px] text-[#64748B]">
                            Evaluated {selectedIssue.diagnostic.evaluatedAt}
                          </span>
                        </div>

                        <p className="text-xs font-medium text-[#183153]">
                          {selectedIssue.diagnostic.summary}
                        </p>

                        <div className="rounded-md border border-[#E2EAF3] bg-[#F8FBFF] p-3 text-xs space-y-1">
                          <p className="text-[#183153]">
                            <span className="font-semibold">
                              {selectedIssue.category === 'hardware'
                                ? 'Probable / Suspected Hardware Cause:'
                                : 'Probable Cause:'}
                            </span>{' '}
                            {selectedIssue.diagnostic.suggestedCause}
                          </p>
                          <p className="text-[#64748B]">
                            <span className="font-semibold text-[#123F68]">Routing:</span>{' '}
                            {selectedIssue.diagnostic.workflowSummary}
                          </p>
                        </div>

                        {selectedIssue.diagnostic.uncertaintyNote ||
                        selectedIssue.diagnostic.insufficientEvidenceReason ? (
                          <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                            <span className="font-semibold">Uncertainty / Evidence Limit:</span>{' '}
                            {selectedIssue.diagnostic.uncertaintyNote ??
                              selectedIssue.diagnostic.insufficientEvidenceReason}
                          </div>
                        ) : null}

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="rounded-md bg-[#F3F7FC] p-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                              Collected Evidence
                            </p>
                            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#183153]">
                              {selectedIssue.diagnostic.evidence.map((ev) => (
                                <li key={ev}>{ev}</li>
                              ))}
                            </ul>
                          </div>

                          <div className="rounded-md bg-[#F3F7FC] p-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                              {selectedIssue.category === 'hardware'
                                ? 'Recommended Inspection Steps'
                                : 'Suggested Solution Steps'}
                            </p>
                            <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-xs text-[#183153]">
                              {selectedIssue.diagnostic.suggestedSteps.map((step) => (
                                <li key={step}>{step}</li>
                              ))}
                            </ol>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="rounded-md bg-[#F3F7FC] px-3 py-2.5 text-xs text-[#64748B]">
                        Diagnostic evaluation has not completed for this issue yet.
                      </p>
                    )}
                  </div>

                  {/* Software Direct Approval vs Hardware Notification + Physical Inspection */}
                  {selectedIssue.category === 'software' ? (
                    (() => {
                      const approval = selectedIssue.softwareApproval ?? {
                        status: 'pending' as const,
                      }
                      const badge = SOFTWARE_APPROVAL_STYLES[approval.status]
                      const canDecide =
                        approval.status === 'pending' &&
                        canRoleApproveIssueCategory(roleLabel, selectedIssue.category)

                      return (
                        <div className="space-y-3 rounded-lg border border-[#E2EAF3] bg-[#F8FBFF] p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h4 className="text-sm font-semibold text-[#183153]">
                                Direct Software Approval &amp; Next Action
                              </h4>
                              <p className="text-xs text-[#64748B]">
                                Super Admin, Lab Technician, or Faculty may directly Approve or Reject. Approval authorizes the next repair stage (execution/verification are tracked separately).
                              </p>
                            </div>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          </div>

                          {approval.decidedByName ? (
                            <div className="rounded-md bg-white px-3 py-2.5 text-xs text-[#183153] ring-1 ring-inset ring-[#E2EAF3] space-y-1">
                              <p className="font-semibold">
                                Decision ({approval.status.toUpperCase()}) recorded by{' '}
                                {approval.decidedByName} ({approval.decidedByRole}) on{' '}
                                {approval.decidedAt}
                              </p>
                              {approval.status === 'rejected' ? (
                                <p className="text-[#DC4545]">
                                  Issue rejected and preserved for further investigation (not resolved).
                                </p>
                              ) : (
                                <p className="text-[#16A36A]">
                                  {approval.nextActionLabel ??
                                    'Authorized for remediation — execute and verify before marking Resolved.'}
                                </p>
                              )}
                              {approval.decisionNote ? (
                                <p className="text-[#64748B]">
                                  Note: {approval.decisionNote}
                                </p>
                              ) : null}
                            </div>
                          ) : null}

                          {canDecide ? (
                            <div className="space-y-2 border-t border-[#E2EAF3] pt-3">
                              <input
                                type="text"
                                value={decisionNote}
                                onChange={(e) => setDecisionNote(e.target.value)}
                                placeholder={`Add ${roleLabel} decision note (optional)...`}
                                className="w-full rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-xs text-[#183153]"
                              />
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  disabled={isMutating}
                                  onClick={() =>
                                    void handleSoftwareDecision(selectedIssue, 'approved')
                                  }
                                  className="cursor-pointer rounded-lg bg-[#16A36A] px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  disabled={isMutating}
                                  onClick={() =>
                                    void handleSoftwareDecision(selectedIssue, 'rejected')
                                  }
                                  className="cursor-pointer rounded-lg border border-[#DC4545]/30 bg-[#DC4545]/10 px-4 py-1.5 text-xs font-semibold text-[#DC4545] hover:bg-[#DC4545]/15"
                                >
                                  Reject
                                </button>
                              </div>
                            </div>
                          ) : null}

                          {approval.status === 'approved' &&
                          selectedIssue.status !== 'resolved' &&
                          !selectedIssue.verification ? (
                            <div className="border-t border-[#E2EAF3] pt-3">
                              <button
                                type="button"
                                disabled={isMutating}
                                onClick={() =>
                                  void handleCompleteSoftwareRemediation(selectedIssue)
                                }
                                className="ui-control cursor-pointer bg-[#0D9EAA] px-3.5 text-xs font-semibold text-white hover:bg-[#0A848F]"
                              >
                                Mark Remediation Verified &amp; Resolved (Sim.)
                              </button>
                            </div>
                          ) : null}
                        </div>
                      )
                    })()
                  ) : (
                    /* HARDWARE ISSUE: Notification routing + Physical Inspection (ZERO approval buttons) */
                    <div className="space-y-4 rounded-lg border border-[#E2EAF3] bg-[#F8FBFF] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-semibold text-[#183153]">
                            Hardware Notification &amp; Physical Inspection
                          </h4>
                          <p className="text-xs text-[#64748B]">
                            Hardware faults notify the assigned Lab Technician and Super Admin for physical bench verification (no approval buttons).
                          </p>
                        </div>
                        <span className="rounded-full bg-[#123F68]/10 px-2.5 py-0.5 text-xs font-semibold text-[#123F68]">
                          {selectedIssue.physicalInspection?.status ?? 'Not Started'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-md bg-white p-3 text-xs ring-1 ring-inset ring-[#E2EAF3]">
                          <p className="font-semibold text-[#183153]">
                            Notification Routing
                          </p>
                          <p className="mt-1 text-[#64748B]">
                            Routed to assigned Lab Technician (
                            <strong className="text-[#183153]">
                              {selectedIssue.assignedToName ?? 'Lab Technician'}
                            </strong>
                            ) and <strong className="text-[#183153]">Super Admin</strong>.
                          </p>
                        </div>
                        <div className="rounded-md bg-white p-3 text-xs ring-1 ring-inset ring-[#E2EAF3]">
                          <p className="font-semibold text-[#183153]">
                            Suspected Hardware Fault
                          </p>
                          <p className="mt-1 text-[#64748B]">
                            {selectedIssue.physicalInspection?.suspectedFault ??
                              selectedIssue.diagnostic?.suspectedFault ??
                              selectedIssue.title}
                          </p>
                        </div>
                      </div>

                      {selectedIssue.physicalInspection?.findings || selectedIssue.physicalInspection?.inspectedByName ? (
                        <div className="rounded-md bg-white px-3 py-2 text-xs text-[#183153] ring-1 ring-inset ring-[#E2EAF3]">
                          <span className="font-semibold">Recorded Physical Findings:</span>{' '}
                          {selectedIssue.physicalInspection.findings || 'No findings text was recorded.'}{' '}
                          <span className="text-[#64748B]">
                            ({selectedIssue.physicalInspection.inspectedByName ?? 'Technician'} ·{' '}
                            {selectedIssue.physicalInspection.updatedAt})
                          </span>
                        </div>
                      ) : null}

                      {!isFaculty && !selectedIssue.physicalInspection?.isSaved && !selectedIssue.physicalInspection?.inspectedByName ? (
                        <div className="space-y-3 border-t border-[#E2EAF3] pt-3">
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor="physical-inspection-status"
                                className="block text-xs font-semibold text-[#183153]"
                              >
                                Physical Inspection Status
                              </label>
                              <select
                                id="physical-inspection-status"
                                value={
                                  inspectionDraftStatus[selectedIssue.id] ??
                                  selectedIssue.physicalInspection?.status ??
                                  'Not Started'
                                }
                                onChange={(e) =>
                                  setInspectionDraftStatus((prev) => ({
                                    ...prev,
                                    [selectedIssue.id]: e.target.value as PhysicalInspectionStatus,
                                  }))
                                }
                                className="mt-1 w-full rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-xs text-[#183153]"
                              >
                                {PHYSICAL_INSPECTION_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div>
                            <label
                              htmlFor="physical-inspection-findings"
                              className="block text-xs font-semibold text-[#183153]"
                            >
                              Physical Inspection Findings
                            </label>
                            <textarea
                              id="physical-inspection-findings"
                              rows={2}
                              value={
                                inspectionDraftFindings[selectedIssue.id] ??
                                selectedIssue.physicalInspection?.findings ??
                                ''
                              }
                              onChange={(e) =>
                                setInspectionDraftFindings((prev) => ({
                                  ...prev,
                                  [selectedIssue.id]: e.target.value,
                                }))
                              }
                              placeholder="Record verified bench inspection notes, cable/PSU checks, or parts replacement..."
                              className="mt-1 w-full rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-xs text-[#183153]"
                            />
                          </div>

                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() => void handleSaveInspection(selectedIssue)}
                            className="ui-control cursor-pointer bg-[#0D9EAA] px-3.5 text-xs font-semibold text-white hover:bg-[#0A848F] disabled:opacity-60"
                          >
                            Save Physical Inspection
                          </button>
                        </div>
                      ) : null}
                    </div>
                  )}

                  {/* Individual Issue History Timeline */}
                  <div className="space-y-2 rounded-lg border border-[#E2EAF3] p-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Issue History ({selectedIssue.history.length})
                    </h4>
                    <ul className="divide-y divide-[#E2EAF3] text-xs">
                      {selectedIssue.history.map((entry) => (
                        <li key={entry.id} className="py-2 first:pt-0 last:pb-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-[#183153]">
                              {entry.action} · {entry.actorName} ({entry.actorRole})
                            </span>
                            <span className="text-[11px] text-[#64748B]">{entry.timestamp}</span>
                          </div>
                          <p className="mt-0.5 text-[#64748B]">{entry.details}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent>
                  <EmptyState
                    title="No issue selected"
                    description="Choose an issue from the queue on the left to inspect its source, evidence, diagnosis, and workflow status."
                  />
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </PageContainer>
  )
}
