import { useMemo, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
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
import {
  canRoleApproveIssueCategory,
  getApprovalAuthorityLabel,
} from '../services/labApiService'
import { formatCategoryLabel } from '../services/notificationService'
import type {
  ApprovedRole,
  DiagnosticConfidence,
  DiagnosticProcessingState,
  IssueCategory,
  IssuePriority,
  IssueRecord,
  IssueStatus,
  RepairApprovalStatus,
} from '../types/labContract'
import type { RoleId } from '../types/navigation'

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

const STATUS_STYLES: Record<IssueStatus, { label: string; className: string }> = {
  open: { label: 'Open', className: 'bg-[#DC4545]/10 text-[#DC4545]' },
  assigned: { label: 'Assigned', className: 'bg-slate-100 text-[#183153]' },
  in_progress: { label: 'In Progress', className: 'bg-[#E6F7F8] text-[#0D9EAA]' },
  awaiting_approval: {
    label: 'Awaiting Approval',
    className: 'bg-[#F59E0B]/15 text-[#B45309]',
  },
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

const APPROVAL_STYLES: Record<
  RepairApprovalStatus,
  { label: string; className: string }
> = {
  pending: { label: 'Pending Approval', className: 'bg-[#F59E0B]/15 text-[#B45309]' },
  approved: { label: 'Approved', className: 'bg-[#16A36A]/12 text-[#16A36A]' },
  rejected: { label: 'Rejected', className: 'bg-[#DC4545]/10 text-[#DC4545]' },
}

const DIAGNOSTIC_STATES: readonly DiagnosticProcessingState[] = [
  'Queued',
  'Running',
  'Completed',
  'Failed',
  'Unavailable',
  'Pending Approval',
  'Executing',
  'Verified',
]

const LIFECYCLE_STEPS: readonly { status: IssueStatus; label: string }[] = [
  { status: 'open', label: 'Reported' },
  { status: 'assigned', label: 'Assigned' },
  { status: 'in_progress', label: 'In Progress' },
  { status: 'awaiting_approval', label: 'Approval' },
  { status: 'resolved', label: 'Resolved' },
]

export function IssueSolutionPage({ roleId }: IssueSolutionPageProps) {
  const [searchParams] = useSearchParams()
  const prefilledComputerId = searchParams.get('computerId') ?? ''
  const urlIssueId = searchParams.get('issueId') ?? ''
  const shouldOpenReport =
    searchParams.get('action') === 'report' || Boolean(prefilledComputerId)

  const { session } = useAuth()
  const {
    dataset,
    isLoading,
    isMutating,
    error,
    refreshDataset,
    createIssue,
    updateIssueStatus,
    assignIssue,
    runRuleDiagnostic,
    updateDiagnosticState,
    submitRepairRequest,
    decideRepairRequest,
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
  const isSuperAdmin = roleId === 'super-admin'

  const [reportFormToggle, setReportFormToggle] = useState<boolean | null>(null)
  const showReportForm = reportFormToggle ?? (isFaculty && !urlIssueId ? true : shouldOpenReport)
  const [viewTab, setViewTab] = useState<'issues' | 'approvals'>('issues')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | IssueStatus>('all')
  const [categoryFilter, setCategoryFilter] = useState<'all' | IssueCategory>('all')
  const [facultyOnlyFilter, setFacultyOnlyFilter] = useState(false)
  const [selectedIssueIdOverride, setSelectedIssueIdOverride] = useState<string | null>(
    null,
  )
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null)

  // Report issue form state
  const [reportComputerOverride, setReportComputerOverride] = useState('')
  const reportComputerId =
    reportComputerOverride || prefilledComputerId || dataset?.computers[0]?.id || ''
  const [reportTitle, setReportTitle] = useState('')
  const [reportDescription, setReportDescription] = useState('')
  const [reportCategory, setReportCategory] = useState<IssueCategory>('hardware')
  const [reportPriority, setReportPriority] = useState<IssuePriority>('medium')
  const [reportReporterName, setReportReporterName] = useState(actorName)

  // Repair request form state
  const [proposedAction, setProposedAction] = useState('')
  const [estimatedImpact, setEstimatedImpact] = useState('')

  // Approval decision note
  const [reviewNote, setReviewNote] = useState('')

  const filteredIssues = useMemo(() => {
    if (!dataset) return []
    const q = searchQuery.trim().toLowerCase()
    return dataset.issues.filter((issue) => {
      if (facultyOnlyFilter && issue.reportedByRole !== 'Faculty') return false
      if (statusFilter !== 'all' && issue.status !== statusFilter) return false
      if (categoryFilter !== 'all' && issue.category !== categoryFilter) return false
      if (!q) return true
      return (
        issue.computerId.toLowerCase().includes(q) ||
        issue.labName.toLowerCase().includes(q) ||
        issue.title.toLowerCase().includes(q) ||
        issue.description.toLowerCase().includes(q)
      )
    })
  }, [categoryFilter, dataset, facultyOnlyFilter, searchQuery, statusFilter])

  const selectedIssue: IssueRecord | null = useMemo(() => {
    if (!dataset) return null
    const preferredId = selectedIssueIdOverride || urlIssueId
    if (preferredId) {
      const found = dataset.issues.find((item) => item.id === preferredId)
      if (found) return found
    }
    return filteredIssues[0] ?? null
  }, [dataset, filteredIssues, selectedIssueIdOverride, urlIssueId])

  const repairRequestIssues = useMemo(() => {
    if (!dataset) return []
    return dataset.issues.filter((item) => item.repairRequest !== null)
  }, [dataset])

  const technicians = useMemo(() => {
    if (!dataset) return []
    return dataset.users.filter((u) => u.role === 'Lab Technician' && u.isActive)
  }, [dataset])

  const handleSubmitIssue = async (event: FormEvent) => {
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
      setFeedbackMessage(
        `${formatCategoryLabel(reportCategory)} submitted to the prototype store, Audit Logs, and routed to the laboratory's assigned technician.`,
      )
      setSelectedIssueIdOverride(null)
    }
  }

  const handleRunDiagnostics = async (issue: IssueRecord) => {
    await updateDiagnosticState(issue.id, 'Queued', roleLabel, actorName)
    await updateDiagnosticState(issue.id, 'Running', roleLabel, actorName)
    const ok = await runRuleDiagnostic(issue.id, roleLabel, actorName)
    if (ok) {
      setFeedbackMessage(
        `Simulated AI diagnostic workflow finished for ${issue.computerId} and notified the assigned laboratory technician.`,
      )
    }
  }

  const handleSubmitRepairRequest = async (event: FormEvent) => {
    event.preventDefault()
    if (!selectedIssue || !proposedAction.trim()) return
    const ok = await submitRepairRequest({
      issueId: selectedIssue.id,
      proposedAction,
      estimatedImpact,
      requestedByRole: roleLabel,
      requestedByName: actorName,
    })
    if (ok) {
      setProposedAction('')
      setEstimatedImpact('')
      setFeedbackMessage(
        `${formatCategoryLabel(selectedIssue.category)} repair request submitted for ${selectedIssue.computerId}. Approval authority: ${getApprovalAuthorityLabel(selectedIssue.category)}.`,
      )
    }
  }

  const handleRepairDecision = async (
    requestId: string,
    computerId: string,
    decision: 'approved' | 'rejected',
  ) => {
    const ok = await decideRepairRequest({
      requestId,
      decision,
      reviewNote,
      actorRole: roleLabel,
      reviewedByName: actorName,
    })
    if (ok) {
      setReviewNote('')
      setFeedbackMessage(
        `Repair request for ${computerId} marked ${decision} by ${roleLabel} (${actorName}) and logged in Audit Logs.`,
      )
    }
  }

  if (isLoading && !dataset) {
    return (
      <PageContainer>
        <LoadingState label="Loading INFRAMIND AI issue reports and diagnostic workflows..." />
      </PageContainer>
    )
  }

  const renderPermissionHint = (category: IssueCategory) => {
    if (category === 'hardware') {
      return 'Hardware Issue policy: Only Super Admin may approve or reject repairs. Lab Technician and Faculty retain inspection/visibility only.'
    }
    return 'Software Issue policy: Either Lab Technician or Faculty may approve or reject repairs (approval by one authorized role is sufficient). Super Admin retains read-only administrative oversight.'
  }

  return (
    <PageContainer>
      <SectionHeader
        eyebrow={`INFRAMIND AI · ${roleLabel}`}
        title="Issue & Solution"
        description={
          isFaculty
            ? 'Report Hardware or Software laboratory issues, track troubleshooting progress, and review authorized Software repair approvals.'
            : 'Inspect reported Hardware/Software issues, evaluate advisory diagnostics, and enforce role-based repair approvals.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[#E2EAF3] bg-white p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setViewTab('issues')}
                className={`cursor-pointer rounded-md px-2.5 py-1.5 ${
                  viewTab === 'issues'
                    ? 'bg-[#E6F7F8] text-[#123F68]'
                    : 'text-[#64748B] hover:text-[#183153]'
                }`}
              >
                Issues Queue
              </button>
              <button
                type="button"
                onClick={() => setViewTab('approvals')}
                className={`cursor-pointer rounded-md px-2.5 py-1.5 ${
                  viewTab === 'approvals'
                    ? 'bg-[#E6F7F8] text-[#123F68]'
                    : 'text-[#64748B] hover:text-[#183153]'
                }`}
              >
                Repair Approvals &amp; History ({repairRequestIssues.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => setReportFormToggle(!showReportForm)}
              className="ui-control cursor-pointer bg-[#0D9EAA] px-3.5 text-[length:var(--font-xs)] font-semibold text-white shadow-2xs hover:bg-[#0A848F]"
            >
              {showReportForm ? 'Hide report form' : 'Report an issue'}
            </button>
          </div>
        }
      />

      <SimulatedDataBanner context="Diagnostic execution states, troubleshooting guidance, and repair approvals are simulated prototype workflows. No remote repair commands are executed on campus hardware." />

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

      {/* Report Issue Form — available to all three approved roles */}
      {showReportForm ? (
        <Card>
          <CardHeader>
            <CardTitle>Report an Issue ({roleLabel})</CardTitle>
            <CardDescription>
              All three approved roles can report Hardware Issues or Software Issues. Reports automatically route to the technician assigned to the computer’s laboratory.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleSubmitIssue(e)} className="space-y-4">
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
                    <option value="hardware">Hardware Issue</option>
                    <option value="software">Software Issue</option>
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
                  placeholder="e.g., Monitor fails to wake or Python IDE fails to launch"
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
                  placeholder="Describe what happened, when it started, and any visible error messages..."
                  className="mt-1 w-full rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-sm text-[#183153] placeholder:text-[#64748B]/70 focus:border-[#0D9EAA] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[#64748B]">
                  {renderPermissionHint(reportCategory)}
                </p>
                <button
                  type="submit"
                  disabled={isMutating}
                  className="ui-control cursor-pointer bg-[#0D9EAA] px-4 text-xs font-semibold text-white hover:bg-[#0A848F] disabled:opacity-60"
                >
                  {isMutating ? 'Submitting...' : 'Submit Issue Report'}
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Repair Approvals & History Tab */}
      {viewTab === 'approvals' ? (
        <Card>
          <CardHeader>
            <CardTitle>Repair Approval Status &amp; Permission Matrix</CardTitle>
            <CardDescription>
              Hardware Issues require Super Admin approval. Software Issues require approval by either Lab Technician or Faculty.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {repairRequestIssues.length === 0 ? (
              <EmptyState
                title="No repair requests recorded"
                description="Repair approval requests submitted from an issue detail view appear here."
              />
            ) : (
              repairRequestIssues.map((issue) => {
                const req = issue.repairRequest!
                const badge = APPROVAL_STYLES[req.status]
                const canDecide = canRoleApproveIssueCategory(roleLabel, issue.category)
                const authorityLabel = getApprovalAuthorityLabel(issue.category)

                return (
                  <div
                    key={req.id}
                    data-repair-card={issue.id}
                    className="rounded-lg border border-[#E2EAF3] bg-[#F8FBFF] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#123F68]">
                          {issue.computerId}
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

                    <p className="mt-2 text-sm font-medium text-[#183153]">
                      {req.proposedAction}
                    </p>
                    <p className="mt-1 text-xs text-[#64748B]">
                      Approval Authority:{' '}
                      <strong className="text-[#123F68]">{authorityLabel}</strong> ·
                      Requested by {req.requestedByName} ({req.requestedAt}) · Impact:{' '}
                      {req.estimatedImpact}
                    </p>

                    {req.reviewedByName ? (
                      <p className="mt-1.5 text-xs font-medium text-[#183153]">
                        Decision by {req.reviewedByName} ({req.reviewedByRole}) on{' '}
                        {req.reviewedAt}
                      </p>
                    ) : null}

                    {req.reviewNote ? (
                      <p className="mt-2 rounded-md bg-white px-3 py-2 text-xs text-[#183153] ring-1 ring-inset ring-[#E2EAF3]">
                        <span className="font-semibold">Reviewer Note:</span> {req.reviewNote}
                      </p>
                    ) : null}

                    {req.status === 'pending' ? (
                      canDecide ? (
                        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#E2EAF3] pt-3">
                          <input
                            type="text"
                            value={reviewNote}
                            onChange={(e) => setReviewNote(e.target.value)}
                            placeholder="Optional approval/rejection note..."
                            className="ui-control-sm min-w-0 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] sm:w-auto sm:flex-1"
                          />
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() =>
                              void handleRepairDecision(req.id, issue.computerId, 'approved')
                            }
                            className="cursor-pointer rounded-md bg-[#16A36A] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
                          >
                            Approve Repair
                          </button>
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() =>
                              void handleRepairDecision(req.id, issue.computerId, 'rejected')
                            }
                            className="cursor-pointer rounded-md border border-[#DC4545]/30 bg-[#DC4545]/10 px-3 py-1.5 text-xs font-medium text-[#DC4545] hover:bg-[#DC4545]/15"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <p className="mt-3 rounded-md border border-[#E2EAF3] bg-white px-3 py-2 text-xs text-[#64748B]">
                          {renderPermissionHint(issue.category)}
                        </p>
                      )
                    ) : null}
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>
      ) : (
        /* Main Issues List + Detail Inspector */
        <div className="ui-grid grid-cols-1 xl:grid-cols-12">
          {/* Left: Issue List */}
          <div className="space-y-4 xl:col-span-5">
            <Card>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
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
                    <option value="hardware">Hardware Issue</option>
                    <option value="software">Software Issue</option>
                  </select>
                  <select
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(e.target.value as 'all' | IssueStatus)
                    }
                    aria-label="Filter by issue status"
                    className="w-full rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-xs text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                  >
                    <option value="all">All statuses</option>
                    <option value="open">Open</option>
                    <option value="assigned">Assigned</option>
                    <option value="in_progress">In Progress</option>
                    <option value="awaiting_approval">Awaiting Approval</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>

                {isFaculty ? (
                  <label className="flex items-center gap-2 text-xs text-[#64748B]">
                    <input
                      type="checkbox"
                      checked={facultyOnlyFilter}
                      onChange={(e) => setFacultyOnlyFilter(e.target.checked)}
                      className="rounded border-[#E2EAF3] text-[#0D9EAA]"
                    />
                    <span>Show only Faculty-reported issues</span>
                  </label>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle>
                    {isFaculty ? 'Reported Issues' : 'Laboratory Issue Queue'}
                  </CardTitle>
                  <CardDescription>
                    Select an issue to inspect category, diagnostics, and approvals.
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
                      description="Clear search or category/status filters to view laboratory issues."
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
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-xs font-semibold text-[#123F68]">
                                  {issue.computerId}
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

          {/* Right: Issue Details, Diagnostic Simulation & Approval Workflow */}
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
                      {selectedIssue.labName} · Reported by {selectedIssue.reportedByName} (
                      {selectedIssue.reportedByRole}) on {selectedIssue.reportedAt}
                    </CardDescription>
                  </div>

                  <span
                    className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[selectedIssue.status].className}`}
                  >
                    {STATUS_STYLES[selectedIssue.status].label}
                  </span>
                </CardHeader>

                <CardContent className="space-y-6">
                  {/* Description & Progress Track */}
                  <div>
                    <p className="text-sm leading-6 text-[#183153]">
                      {selectedIssue.description}
                    </p>

                    <div className="mt-4 rounded-lg border border-[#E2EAF3] bg-[#F8FBFF] p-3">
                      <p className="text-[length:var(--font-2xs)] font-semibold uppercase tracking-wider text-[#64748B]">
                        Issue Progress
                      </p>
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-1.5">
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
                          <option value="awaiting_approval">Awaiting Approval</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </div>

                      {isSuperAdmin ? (
                        <div>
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
                        </div>
                      ) : (
                        <div className="flex flex-col justify-end">
                          <p className="text-xs font-semibold text-[#183153]">
                            Assigned Technician
                          </p>
                          <p className="mt-1.5 rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-xs text-[#64748B]">
                            {selectedIssue.assignedToName ?? 'Unassigned'}
                          </p>
                        </div>
                      )}
                    </div>
                  ) : null}

                  {/* Diagnostic Evidence & Simulated AI Processing States */}
                  <div className="space-y-3 rounded-lg border border-[#E2EAF3] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-semibold text-[#183153]">
                          Diagnostic Evidence &amp; Advisory Solution
                        </h4>
                        <p className="text-xs text-[#64748B]">
                          Simulated AI diagnostic states &amp; rule-based evaluation (advisory guidance only — no real remote execution).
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
                                ? 'Re-run Demo Diagnostics'
                                : 'Run Demo Diagnostics'}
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
                              Hardware Inspection Flagged
                            </span>
                          ) : null}
                          <span className="text-[11px] text-[#64748B]">
                            Evaluated {selectedIssue.diagnostic.evaluatedAt}
                          </span>
                        </div>

                        <p className="text-xs font-medium text-[#183153]">
                          {selectedIssue.diagnostic.summary}
                        </p>

                        <div className="grid grid-cols-1 gap-2 rounded-md border border-[#E2EAF3] bg-[#F8FBFF] p-3 text-xs sm:grid-cols-2">
                          <p className="text-[#183153]">
                            <span className="font-semibold">Suggested Cause:</span>{' '}
                            {selectedIssue.diagnostic.suggestedCause}
                          </p>
                          <p className="text-[#123F68]">
                            <span className="font-semibold">Approval Requirement:</span>{' '}
                            {selectedIssue.diagnostic.approvalRequirement}
                          </p>
                        </div>

                        {selectedIssue.diagnostic.insufficientEvidenceReason ? (
                          <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                            <span className="font-semibold">Insufficient evidence:</span>{' '}
                            {selectedIssue.diagnostic.insufficientEvidenceReason}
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
                              Suggested Troubleshooting Steps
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
                        {isFaculty
                          ? 'A Lab Technician has not evaluated diagnostic evidence for this issue yet.'
                          : 'No diagnostic evaluation recorded yet. Click "Run Demo Diagnostics" to generate rule-based advisory findings and notify the assigned lab technician.'}
                      </p>
                    )}
                  </div>

                  {/* Repair Approval Workflow — Role & Category Enforced */}
                  {selectedIssue.repairRequest ? (
                    (() => {
                      const req = selectedIssue.repairRequest!
                      const canDecide = canRoleApproveIssueCategory(
                        roleLabel,
                        selectedIssue.category,
                      )
                      return (
                        <div className="space-y-3 rounded-lg border border-[#E2EAF3] bg-[#F8FBFF] p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h4 className="text-sm font-semibold text-[#183153]">
                                Repair Approval Status (
                                {getApprovalAuthorityLabel(selectedIssue.category)})
                              </h4>
                              <p className="text-xs text-[#64748B]">
                                Requested by {req.requestedByName} ({req.requestedByRole}) on{' '}
                                {req.requestedAt}
                              </p>
                            </div>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                APPROVAL_STYLES[req.status].className
                              }`}
                            >
                              {APPROVAL_STYLES[req.status].label}
                            </span>
                          </div>

                          <p className="text-xs text-[#183153]">
                            <span className="font-semibold">Proposed action:</span>{' '}
                            {req.proposedAction}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            <span className="font-semibold">Estimated impact:</span>{' '}
                            {req.estimatedImpact}
                          </p>

                          {req.reviewedByName ? (
                            <p className="text-xs font-medium text-[#183153]">
                              Reviewed by {req.reviewedByName} ({req.reviewedByRole}) on{' '}
                              {req.reviewedAt}
                            </p>
                          ) : null}

                          {req.reviewNote ? (
                            <p className="rounded-md bg-white px-3 py-2 text-xs text-[#183153] ring-1 ring-inset ring-[#E2EAF3]">
                              <span className="font-semibold">Reviewer note:</span>{' '}
                              {req.reviewNote}
                            </p>
                          ) : null}

                          {req.status === 'pending' ? (
                            canDecide ? (
                              <div className="space-y-2 border-t border-[#E2EAF3] pt-3">
                                <input
                                  type="text"
                                  value={reviewNote}
                                  onChange={(e) => setReviewNote(e.target.value)}
                                  placeholder={`Add ${roleLabel} approval or rejection note...`}
                                  className="w-full rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-xs text-[#183153]"
                                />
                                <div className="flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    disabled={isMutating}
                                    onClick={() =>
                                      void handleRepairDecision(
                                        req.id,
                                        selectedIssue.computerId,
                                        'approved',
                                      )
                                    }
                                    className="cursor-pointer rounded-lg bg-[#16A36A] px-3.5 py-1.5 text-xs font-medium text-white hover:opacity-90"
                                  >
                                    Approve Repair Request
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isMutating}
                                    onClick={() =>
                                      void handleRepairDecision(
                                        req.id,
                                        selectedIssue.computerId,
                                        'rejected',
                                      )
                                    }
                                    className="cursor-pointer rounded-lg border border-[#DC4545]/30 bg-[#DC4545]/10 px-3.5 py-1.5 text-xs font-medium text-[#DC4545] hover:bg-[#DC4545]/15"
                                  >
                                    Reject Request
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <p className="rounded-md border border-[#E2EAF3] bg-white px-3 py-2 text-xs text-[#64748B]">
                                {renderPermissionHint(selectedIssue.category)}
                              </p>
                            )
                          ) : null}
                        </div>
                      )
                    })()
                  ) : !isFaculty ? (
                    <form
                      onSubmit={(e) => void handleSubmitRepairRequest(e)}
                      className="space-y-3 rounded-lg border border-[#E2EAF3] bg-[#F8FBFF] p-4"
                    >
                      <div>
                        <h4 className="text-sm font-semibold text-[#183153]">
                          Submit Repair Approval Request (
                          {formatCategoryLabel(selectedIssue.category)})
                        </h4>
                        <p className="text-xs text-[#64748B]">
                          {selectedIssue.category === 'hardware'
                            ? 'Hardware Issue requests notify Super Admin for required sign-off.'
                            : 'Software Issue requests notify the assigned Lab Technician and Faculty for single-role approval.'}
                        </p>
                      </div>
                      <input
                        type="text"
                        required
                        value={proposedAction}
                        onChange={(e) => setProposedAction(e.target.value)}
                        placeholder="Proposed repair action (e.g., Replace patch lead or update software baseline)"
                        className="w-full rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-xs text-[#183153]"
                      />
                      <input
                        type="text"
                        value={estimatedImpact}
                        onChange={(e) => setEstimatedImpact(e.target.value)}
                        placeholder="Estimated downtime / impact (e.g., 15 mins between classes)"
                        className="w-full rounded-lg border border-[#E2EAF3] bg-white px-3 py-2 text-xs text-[#183153]"
                      />
                      <button
                        type="submit"
                        disabled={isMutating}
                        className="ui-control cursor-pointer bg-[#0D9EAA] px-3.5 text-xs font-semibold text-white hover:bg-[#0A848F] disabled:opacity-60"
                      >
                        Request {getApprovalAuthorityLabel(selectedIssue.category)} Approval
                      </button>
                    </form>
                  ) : null}
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent>
                  <EmptyState
                    title="No issue selected"
                    description="Choose an issue from the queue on the left to inspect its details, diagnostics, and progress."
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
