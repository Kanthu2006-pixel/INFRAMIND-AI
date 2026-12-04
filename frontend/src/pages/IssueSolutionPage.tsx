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
import { useLabData } from '../context/useLabData'
import type {
  ApprovedRole,
  DiagnosticConfidence,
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
  high: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/80',
  medium: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/80',
  low: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200',
}

const STATUS_STYLES: Record<IssueStatus, { label: string; className: string }> = {
  open: { label: 'Open', className: 'bg-rose-50 text-rose-700' },
  assigned: { label: 'Assigned', className: 'bg-slate-100 text-slate-700' },
  in_progress: { label: 'In Progress', className: 'bg-blue-50 text-blue-700' },
  awaiting_approval: {
    label: 'Awaiting Approval',
    className: 'bg-amber-50 text-amber-700',
  },
  resolved: { label: 'Resolved', className: 'bg-emerald-50 text-emerald-700' },
}

const CONFIDENCE_STYLES: Record<DiagnosticConfidence, { label: string; className: string }> = {
  high: { label: 'High Confidence', className: 'bg-emerald-50 text-emerald-700' },
  moderate: { label: 'Moderate Confidence', className: 'bg-blue-50 text-blue-700' },
  insufficient: {
    label: 'Insufficient Evidence',
    className: 'bg-amber-50 text-amber-700',
  },
}

const APPROVAL_STYLES: Record<RepairApprovalStatus, { label: string; className: string }> = {
  pending: { label: 'Pending Super Admin Approval', className: 'bg-amber-50 text-amber-700' },
  approved: { label: 'Approved', className: 'bg-emerald-50 text-emerald-700' },
  rejected: { label: 'Rejected', className: 'bg-rose-50 text-rose-700' },
}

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
  const shouldOpenReport =
    searchParams.get('action') === 'report' || Boolean(prefilledComputerId)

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
    submitRepairRequest,
    decideRepairRequest,
    clearError,
  } = useLabData()

  const roleLabel = ROLE_LABELS[roleId]
  const isFaculty = roleId === 'faculty'
  const isTechnician = roleId === 'lab-technician'
  const isSuperAdmin = roleId === 'super-admin'

  const [reportFormToggle, setReportFormToggle] = useState<boolean | null>(null)
  const showReportForm = reportFormToggle ?? (isFaculty || shouldOpenReport)
  const [viewTab, setViewTab] = useState<'issues' | 'approvals'>('issues')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | IssueStatus>('all')
  const [facultyOnlyFilter, setFacultyOnlyFilter] = useState(isFaculty)
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null)
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null)

  // Report issue form state
  const [reportComputerOverride, setReportComputerOverride] = useState('')
  const reportComputerId =
    reportComputerOverride || prefilledComputerId || dataset?.computers[0]?.id || ''
  const [reportTitle, setReportTitle] = useState('')
  const [reportDescription, setReportDescription] = useState('')
  const [reportCategory, setReportCategory] = useState<IssueCategory>('hardware')
  const [reportPriority, setReportPriority] = useState<IssuePriority>('medium')
  const [reportReporterName, setReportReporterName] = useState(
    isFaculty ? 'Dr. M. Rao' : isTechnician ? 'R. Nair' : 'A. Sharma',
  )

  // Repair request form state (Lab Technician)
  const [proposedAction, setProposedAction] = useState('')
  const [estimatedImpact, setEstimatedImpact] = useState('')

  // Approval decision note (Super Admin)
  const [reviewNote, setReviewNote] = useState('')

  const filteredIssues = useMemo(() => {
    if (!dataset) return []
    const q = searchQuery.trim().toLowerCase()
    return dataset.issues.filter((issue) => {
      if (facultyOnlyFilter && issue.reportedByRole !== 'Faculty') return false
      if (statusFilter !== 'all' && issue.status !== statusFilter) return false
      if (!q) return true
      return (
        issue.id.toLowerCase().includes(q) ||
        issue.computerId.toLowerCase().includes(q) ||
        issue.labName.toLowerCase().includes(q) ||
        issue.title.toLowerCase().includes(q) ||
        issue.description.toLowerCase().includes(q)
      )
    })
  }, [dataset, facultyOnlyFilter, searchQuery, statusFilter])

  const selectedIssue: IssueRecord | null = useMemo(() => {
    if (!dataset) return null
    if (selectedIssueId) {
      const found = dataset.issues.find((item) => item.id === selectedIssueId)
      if (found) return found
    }
    return filteredIssues[0] ?? null
  }, [dataset, filteredIssues, selectedIssueId])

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
        'Issue report submitted to the prototype store and recorded in Audit Logs.',
      )
      setSelectedIssueId(null)
    }
  }

  const handleSubmitRepairRequest = async (event: FormEvent) => {
    event.preventDefault()
    if (!selectedIssue || !proposedAction.trim()) return
    const ok = await submitRepairRequest({
      issueId: selectedIssue.id,
      proposedAction,
      estimatedImpact,
      requestedByName: 'R. Nair',
    })
    if (ok) {
      setProposedAction('')
      setEstimatedImpact('')
      setFeedbackMessage(
        `Advisory repair request submitted for ${selectedIssue.id}. Awaiting Super Admin approval.`,
      )
    }
  }

  const handleRepairDecision = async (
    requestId: string,
    decision: 'approved' | 'rejected',
  ) => {
    const ok = await decideRepairRequest({
      requestId,
      decision,
      reviewNote,
      reviewedByName: 'A. Sharma',
    })
    if (ok) {
      setReviewNote('')
      setFeedbackMessage(
        `Repair request ${requestId} marked ${decision}. Recorded in Audit Logs.`,
      )
    }
  }

  if (isLoading && !dataset) {
    return (
      <PageContainer>
        <LoadingState label="Loading issue reports and diagnostic workflows..." />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <SectionHeader
        eyebrow={`${roleLabel} Workspace`}
        title="Issue & Solution"
        description={
          isFaculty
            ? 'Report laboratory computer issues and track troubleshooting progress.'
            : 'Inspect reported issues, evaluate advisory diagnostics, and coordinate repair approvals.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {!isFaculty ? (
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setViewTab('issues')}
                  className={`cursor-pointer rounded-md px-2.5 py-1.5 ${
                    viewTab === 'issues'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Issues Queue
                </button>
                <button
                  type="button"
                  onClick={() => setViewTab('approvals')}
                  className={`cursor-pointer rounded-md px-2.5 py-1.5 ${
                    viewTab === 'approvals'
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Repair Status &amp; History ({repairRequestIssues.length})
                </button>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => setReportFormToggle(!showReportForm)}
              className="cursor-pointer rounded-lg border border-blue-200 bg-blue-600 px-3.5 py-2 text-xs font-medium text-white shadow-2xs hover:bg-blue-700"
            >
              {showReportForm ? 'Hide report form' : 'Report an issue'}
            </button>
          </div>
        }
      />

      <SimulatedDataBanner context="Suggested troubleshooting steps and repair approvals are advisory-only prototype workflows. No remote repair or script execution occurs." />

      {error ? (
        <ErrorBanner message={error} onRetry={() => void refreshDataset()} onDismiss={clearError} />
      ) : null}

      {feedbackMessage ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircleIcon className="h-4 w-4 text-emerald-600" />
            <span>{feedbackMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            className="cursor-pointer text-emerald-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Report Issue Form */}
      {showReportForm ? (
        <Card>
          <CardHeader>
            <CardTitle>Report an Issue</CardTitle>
            <CardDescription>
              Submit a new workstation incident report to the laboratory queue.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleSubmitIssue(e)} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label htmlFor="report-computer" className="block text-xs font-medium text-slate-700">
                    Workstation
                  </label>
                  <select
                    id="report-computer"
                    value={reportComputerId}
                    onChange={(e) => setReportComputerOverride(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    {dataset?.computers.map((computer) => (
                      <option key={computer.id} value={computer.id}>
                        {computer.id} — {computer.labName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="report-category" className="block text-xs font-medium text-slate-700">
                    Category
                  </label>
                  <select
                    id="report-category"
                    value={reportCategory}
                    onChange={(e) => setReportCategory(e.target.value as IssueCategory)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="hardware">Hardware</option>
                    <option value="network">Network</option>
                    <option value="software">Software</option>
                    <option value="peripherals">Peripherals</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="report-priority" className="block text-xs font-medium text-slate-700">
                    Priority
                  </label>
                  <select
                    id="report-priority"
                    value={reportPriority}
                    onChange={(e) => setReportPriority(e.target.value as IssuePriority)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="report-name" className="block text-xs font-medium text-slate-700">
                    Reporter Name ({roleLabel})
                  </label>
                  <input
                    id="report-name"
                    type="text"
                    value={reportReporterName}
                    onChange={(e) => setReportReporterName(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="report-title" className="block text-xs font-medium text-slate-700">
                  Issue Summary
                </label>
                <input
                  id="report-title"
                  type="text"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  required
                  placeholder="e.g., Monitor fails to wake or no Ethernet link in lab session"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="report-description" className="block text-xs font-medium text-slate-700">
                  Observed Symptoms &amp; Context
                </label>
                <textarea
                  id="report-description"
                  rows={3}
                  value={reportDescription}
                  onChange={(e) => setReportDescription(e.target.value)}
                  required
                  placeholder="Describe what happened, when it started, and any visible error messages..."
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="submit"
                  disabled={isMutating}
                  className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {isMutating ? 'Submitting...' : 'Submit Issue Report'}
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Repair Status & History Tab (Technician / Super Admin only) */}
      {!isFaculty && viewTab === 'approvals' ? (
        <Card>
          <CardHeader>
            <CardTitle>Repair Approval Status &amp; History</CardTitle>
            <CardDescription>
              Advisory repair requests submitted by Lab Technicians and reviewed by Super Admin.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {repairRequestIssues.length === 0 ? (
              <EmptyState
                title="No repair requests recorded"
                description="Repair approval requests submitted from an issue's detail view will appear here."
              />
            ) : (
              repairRequestIssues.map((issue) => {
                const req = issue.repairRequest!
                const badge = APPROVAL_STYLES[req.status]
                return (
                  <div
                    key={req.id}
                    className="rounded-lg border border-slate-200 bg-slate-50/50 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-blue-700">
                          {req.id}
                        </span>
                        <span className="font-mono font-semibold text-slate-800">
                          {issue.id} · {issue.computerId}
                        </span>
                        <span className="text-slate-500">{issue.labName}</span>
                      </div>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <p className="mt-2 text-sm font-medium text-slate-900">
                      {req.proposedAction}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Requested by {req.requestedByName} ({req.requestedAt}) · Impact:{' '}
                      {req.estimatedImpact}
                    </p>
                    {req.reviewNote ? (
                      <p className="mt-2 rounded-md bg-white px-3 py-2 text-xs text-slate-700 ring-1 ring-inset ring-slate-200">
                        <span className="font-semibold">Super Admin Note:</span>{' '}
                        {req.reviewNote}
                      </p>
                    ) : null}

                    {isSuperAdmin && req.status === 'pending' ? (
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3">
                        <input
                          type="text"
                          value={reviewNote}
                          onChange={(e) => setReviewNote(e.target.value)}
                          placeholder="Optional approval/rejection note..."
                          className="ui-control-sm min-w-0 w-full border border-slate-200 bg-white px-3 text-slate-900 sm:w-auto sm:flex-1"
                        />
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => void handleRepairDecision(req.id, 'approved')}
                          className="cursor-pointer rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                        >
                          Approve Repair
                        </button>
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => void handleRepairDecision(req.id, 'rejected')}
                          className="cursor-pointer rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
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
        /* Main Issues List + Detail Inspector */
        <div className="ui-grid grid-cols-1 xl:grid-cols-12">
          {/* Left: Issue List */}
          <div className="space-y-4 xl:col-span-5">
            <Card>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search issue ID, PC, or summary..."
                    aria-label="Search issues"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                  />
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as 'all' | IssueStatus)}
                    aria-label="Filter by issue status"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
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
                  <label className="flex items-center gap-2 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={facultyOnlyFilter}
                      onChange={(e) => setFacultyOnlyFilter(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600"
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
                    Select an issue to view details and progress.
                  </CardDescription>
                </div>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                  {filteredIssues.length}
                </span>
              </CardHeader>
              <CardContent className="p-0 sm:p-0">
                {filteredIssues.length === 0 ? (
                  <div className="p-5">
                    <EmptyState
                      title="No issues match your filters"
                      description="Clear search or status filters to view laboratory issues."
                    />
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {filteredIssues.map((issue) => {
                      const isSelected = selectedIssue?.id === issue.id
                      const statusMeta = STATUS_STYLES[issue.status]
                      return (
                        <li key={issue.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedIssueId(issue.id)}
                            className={`w-full cursor-pointer px-5 py-3.5 text-left transition-colors ${
                              isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50/70'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-semibold text-blue-700">
                                  {issue.id}
                                </span>
                                <span className="font-mono text-xs font-medium text-slate-800">
                                  {issue.computerId}
                                </span>
                              </div>
                              <span
                                className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${statusMeta.className}`}
                              >
                                {statusMeta.label}
                              </span>
                            </div>
                            <p className="mt-1 text-sm font-medium text-slate-900">
                              {issue.title}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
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

          {/* Right: Issue Details, Diagnostic Evidence & Approval Workflow */}
          <div className="xl:col-span-7">
            {selectedIssue ? (
              <Card>
                <CardHeader className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-blue-700">
                        {selectedIssue.id}
                      </span>
                      <span className="font-mono text-xs font-semibold text-slate-800">
                        {selectedIssue.computerId}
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
                    <p className="text-sm leading-6 text-slate-700">
                      {selectedIssue.description}
                    </p>

                    <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                      <p className="text-[length:var(--font-2xs)] font-semibold uppercase tracking-wider text-slate-500">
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
                                  isCompletedOrCurrent ? 'bg-blue-600' : 'bg-slate-200'
                                }`}
                              />
                              <span
                                className={`mt-1 block text-[11px] font-medium ${
                                  isCompletedOrCurrent ? 'text-slate-900' : 'text-slate-400'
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
                    <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-slate-50/50 p-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="issue-status-select"
                          className="block text-xs font-semibold text-slate-700"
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
                              roleLabel,
                            )
                          }
                          className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900"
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
                            className="block text-xs font-semibold text-slate-700"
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
                                  'A. Sharma',
                                )
                              }
                            }}
                            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900"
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
                          <p className="text-xs font-semibold text-slate-700">
                            Assigned Technician
                          </p>
                          <p className="mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
                            {selectedIssue.assignedToName ?? 'Unassigned'}
                          </p>
                        </div>
                      )}
                    </div>
                  ) : null}

                  {/* Diagnostic Evidence & Suggested Solutions */}
                  <div className="space-y-3 rounded-lg border border-slate-200 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-semibold text-slate-900">
                          Diagnostic Evidence &amp; Advisory Solution
                        </h4>
                        <p className="text-xs text-slate-500">
                          Rule-based prototype evaluation (advisory guidance only).
                        </p>
                      </div>

                      {!isFaculty ? (
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() =>
                            void runRuleDiagnostic(
                              selectedIssue.id,
                              roleLabel,
                              roleLabel,
                            )
                          }
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                        >
                          <RefreshCwIcon className="h-3.5 w-3.5" />
                          <span>
                            {selectedIssue.diagnostic
                              ? 'Re-run Demo Diagnostics'
                              : 'Run Demo Diagnostics'}
                          </span>
                        </button>
                      ) : null}
                    </div>

                    {selectedIssue.diagnostic ? (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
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
                          <span className="text-[11px] text-slate-400">
                            Evaluated {selectedIssue.diagnostic.evaluatedAt}
                          </span>
                        </div>

                        <p className="text-xs font-medium text-slate-800">
                          {selectedIssue.diagnostic.summary}
                        </p>

                        {selectedIssue.diagnostic.insufficientEvidenceReason ? (
                          <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                            <span className="font-semibold">Insufficient evidence:</span>{' '}
                            {selectedIssue.diagnostic.insufficientEvidenceReason}
                          </div>
                        ) : null}

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="rounded-md bg-slate-50 p-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              Collected Evidence
                            </p>
                            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-700">
                              {selectedIssue.diagnostic.evidence.map((ev) => (
                                <li key={ev}>{ev}</li>
                              ))}
                            </ul>
                          </div>

                          <div className="rounded-md bg-slate-50 p-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              Suggested Troubleshooting Steps
                            </p>
                            <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-xs text-slate-700">
                              {selectedIssue.diagnostic.suggestedSteps.map((step) => (
                                <li key={step}>{step}</li>
                              ))}
                            </ol>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="rounded-md bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
                        {isFaculty
                          ? 'A Lab Technician has not evaluated diagnostic evidence for this issue yet.'
                          : 'No diagnostic evaluation recorded yet. Click "Run Demo Diagnostics" to generate rule-based advisory findings.'}
                      </p>
                    )}
                  </div>

                  {/* Repair Approval Workflow */}
                  {selectedIssue.repairRequest ? (
                    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/60 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-semibold text-slate-900">
                            Repair Approval Status ({selectedIssue.repairRequest.id})
                          </h4>
                          <p className="text-xs text-slate-500">
                            Requested by {selectedIssue.repairRequest.requestedByName} on{' '}
                            {selectedIssue.repairRequest.requestedAt}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            APPROVAL_STYLES[selectedIssue.repairRequest.status].className
                          }`}
                        >
                          {APPROVAL_STYLES[selectedIssue.repairRequest.status].label}
                        </span>
                      </div>

                      <p className="text-xs text-slate-800">
                        <span className="font-semibold">Proposed action:</span>{' '}
                        {selectedIssue.repairRequest.proposedAction}
                      </p>
                      <p className="text-xs text-slate-600">
                        <span className="font-semibold">Estimated impact:</span>{' '}
                        {selectedIssue.repairRequest.estimatedImpact}
                      </p>

                      {selectedIssue.repairRequest.reviewNote ? (
                        <p className="rounded-md bg-white px-3 py-2 text-xs text-slate-700 ring-1 ring-inset ring-slate-200">
                          <span className="font-semibold">Reviewer note:</span>{' '}
                          {selectedIssue.repairRequest.reviewNote}
                        </p>
                      ) : null}

                      {isSuperAdmin &&
                      selectedIssue.repairRequest.status === 'pending' ? (
                        <div className="space-y-2 border-t border-slate-200 pt-3">
                          <input
                            type="text"
                            value={reviewNote}
                            onChange={(e) => setReviewNote(e.target.value)}
                            placeholder="Add Super Admin approval or rejection note..."
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                          />
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={isMutating}
                              onClick={() =>
                                void handleRepairDecision(
                                  selectedIssue.repairRequest!.id,
                                  'approved',
                                )
                              }
                              className="cursor-pointer rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                            >
                              Approve Repair Request
                            </button>
                            <button
                              type="button"
                              disabled={isMutating}
                              onClick={() =>
                                void handleRepairDecision(
                                  selectedIssue.repairRequest!.id,
                                  'rejected',
                                )
                              }
                              className="cursor-pointer rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                            >
                              Reject Request
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : isTechnician ? (
                    <form
                      onSubmit={(e) => void handleSubmitRepairRequest(e)}
                      className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-4"
                    >
                      <div>
                        <h4 className="text-sm font-semibold text-slate-900">
                          Submit Repair Approval Request
                        </h4>
                        <p className="text-xs text-slate-500">
                          Request Super Admin sign-off before carrying out physical or workstation repair steps.
                        </p>
                      </div>
                      <input
                        type="text"
                        required
                        value={proposedAction}
                        onChange={(e) => setProposedAction(e.target.value)}
                        placeholder="Proposed repair action (e.g., Replace patch lead and verify port)"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                      />
                      <input
                        type="text"
                        value={estimatedImpact}
                        onChange={(e) => setEstimatedImpact(e.target.value)}
                        placeholder="Estimated downtime / impact (e.g., 15 mins between classes)"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                      />
                      <button
                        type="submit"
                        disabled={isMutating}
                        className="cursor-pointer rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                      >
                        Request Super Admin Approval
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
