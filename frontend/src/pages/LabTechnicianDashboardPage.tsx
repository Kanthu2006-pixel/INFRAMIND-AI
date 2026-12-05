import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { StatCard } from '../components/dashboard/StatCard'
import {
  AlertTriangleIcon,
  ClockIcon,
  MonitorIcon,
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
import { formatCategoryLabel } from '../services/notificationService'
import {
  findLaboratoryById,
  resolveTechnicianAssignedLabId,
} from '../utils/technicianAssignment'

export function LabTechnicianDashboardPage() {
  const { session } = useAuth()
  const {
    dataset,
    isLoading,
    isMutating,
    error,
    runMonitoringCycle,
    simulateAbnormalCondition,
    refreshDataset,
    clearError,
  } = useLabData()

  const [notice, setNotice] = useState<string | null>(null)
  const actorName =
    session?.roleId === 'lab-technician' ? session.displayName : 'R. Nair'

  const scoped = useMemo(() => {
    const labs = dataset?.labs ?? []
    const users = dataset?.users ?? []
    const assignedLabId = resolveTechnicianAssignedLabId(
      session,
      actorName,
      users,
      labs,
    )
    const assignedLab = findLaboratoryById(assignedLabId, labs)

    const labComputers = (dataset?.computers ?? []).filter(
      (c) => c.labId === assignedLabId,
    )
    const labIssues = (dataset?.issues ?? []).filter(
      (i) => i.labId === assignedLabId,
    )
    const detectedIssues = labIssues.filter(
      (i) => i.source === 'AI_DETECTED' && i.status !== 'resolved',
    )
    const softwarePendingApproval = labIssues.filter(
      (i) => i.category === 'software' && (i.softwareApproval?.status ?? 'pending') === 'pending',
    )
    const hardwareAlerts = labIssues.filter(
      (i) => i.category === 'hardware' && i.status !== 'resolved',
    )
    const recentAiDiagnoses = labIssues
      .filter((i) => i.source === 'AI_DETECTED' && i.diagnostic !== null)
      .slice(0, 5)

    return {
      assignedLabId,
      assignedLab,
      labComputers,
      detectedIssues,
      softwarePendingApproval,
      hardwareAlerts,
      recentAiDiagnoses,
    }
  }, [actorName, dataset, session])

  const handleRunScan = async () => {
    const ok = await runMonitoringCycle('manual_scan', actorName)
    if (ok) {
      setNotice(
        `Monitoring scan completed; ${scoped.assignedLab?.code ?? 'assigned lab'} alerts updated cleanly without duplicates.`,
      )
    }
  }

  const handleSimulateLabFault = async () => {
    const ok = await simulateAbnormalCondition(
      'software_fault',
      actorName,
      scoped.assignedLabId,
    )
    if (ok) {
      setNotice(
        `Simulated abnormal telemetry detected in ${scoped.assignedLab?.code ?? 'assigned laboratory'} and diagnosed automatically.`,
      )
    }
  }

  if (isLoading && !dataset) {
    return (
      <PageContainer>
        <LoadingState label="Loading INFRAMIND AI Lab Technician workspace..." />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <div className="space-y-2.5">
        <SectionHeader
          eyebrow={`INFRAMIND AI · ${scoped.assignedLab?.code ?? 'Assigned Lab'}`}
          title="Welcome, Lab Technician"
          description="AI fault monitoring, rule-based diagnoses, direct software approvals, and hardware inspection alerts for your assigned laboratory."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isMutating}
                onClick={() => void handleSimulateLabFault()}
                className="ui-control inline-flex cursor-pointer items-center border border-[#E2EAF3] bg-white px-3 text-[length:var(--font-xs)] font-medium text-[#183153] hover:bg-[#F3F7FC] disabled:opacity-60"
              >
                Simulate Lab Fault
              </button>
              <button
                type="button"
                disabled={isMutating}
                onClick={() => void handleRunScan()}
                className="ui-control inline-flex cursor-pointer items-center gap-1.5 bg-[#0D9EAA] px-3.5 text-[length:var(--font-xs)] font-semibold text-white shadow-2xs hover:bg-[#0A848F] disabled:opacity-60"
              >
                <RefreshCwIcon className="h-3.5 w-3.5" />
                <span>Run Monitoring Scan</span>
              </button>
            </div>
          }
        />

        {/* Assigned Laboratory banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0D9EAA]/30 bg-white px-4 py-3 text-[length:var(--font-xs)]">
          <div>
            <span className="font-semibold text-[#183153]">
              Assigned Laboratory:{' '}
              <span className="text-[#0D9EAA]">
                {scoped.assignedLab?.name ?? 'Unassigned'}
              </span>
            </span>
            <p className="text-[#64748B]">
              {scoped.assignedLab?.location} · Technician: <strong className="text-[#183153]">{actorName}</strong> (Exclusive single-lab dashboard scope)
            </p>
          </div>
          <Link
            to="/lab-technician/lab-systems"
            className="rounded-lg bg-[#E6F7F8] px-3 py-1.5 font-semibold text-[#123F68] hover:bg-[#0D9EAA] hover:text-white"
          >
            Manage Lab Systems →
          </Link>
        </div>

        <SimulatedDataBanner context="Computer telemetry and AI diagnostic results are rule-based prototype simulations scoped to your assigned laboratory." />
      </div>

      {error ? (
        <ErrorBanner
          message={error}
          onRetry={() => void refreshDataset()}
          onDismiss={clearError}
        />
      ) : null}

      {notice ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#0D9EAA]/30 bg-[#E6F7F8]/60 px-4 py-2.5 text-xs font-medium text-[#123F68]">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="cursor-pointer hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Required Lab Technician Stat Cards (assigned lab only) */}
      <section aria-label="Technician overview statistics" className="ui-stat-grid">
        <StatCard
          title="Registered Computers"
          value={scoped.labComputers.length}
          icon={<MonitorIcon className="h-5 w-5" />}
          statusLabel={scoped.assignedLab?.code ?? 'Assigned Lab'}
          tone="neutral"
          description="Exclusive lab inventory"
        />
        <StatCard
          title="Detected Issues"
          value={scoped.detectedIssues.length}
          icon={<AlertTriangleIcon className="h-5 w-5" />}
          statusLabel="AI_DETECTED"
          tone={scoped.detectedIssues.length > 0 ? 'danger' : 'success'}
          description="In assigned lab"
        />
        <StatCard
          title="Software Pending Approval"
          value={scoped.softwarePendingApproval.length}
          icon={<ClockIcon className="h-5 w-5" />}
          statusLabel="Direct Approve/Reject"
          tone={scoped.softwarePendingApproval.length > 0 ? 'warning' : 'success'}
          description="Assigned lab queue"
        />
        <StatCard
          title="Hardware Alerts"
          value={scoped.hardwareAlerts.length}
          icon={<AlertTriangleIcon className="h-5 w-5" />}
          statusLabel="Physical Inspection"
          tone={scoped.hardwareAlerts.length > 0 ? 'warning' : 'success'}
          description="Assigned lab queue"
        />
      </section>

      {/* Row 1: Recent AI Diagnoses + Assigned Lab Workstations */}
      <div className="ui-grid grid-cols-1 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <Card className="h-full">
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Recent AI Diagnoses ({scoped.assignedLab?.code})</CardTitle>
                <CardDescription>
                  AI-detected faults, probable causes, and recommended actions strictly for your assigned laboratory.
                </CardDescription>
              </div>
              <Link
                to="/lab-technician/issue-solution"
                className="text-[length:var(--font-xs)] font-semibold text-[#0D9EAA] hover:text-[#0A848F]"
              >
                View AI Queue →
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {scoped.recentAiDiagnoses.length === 0 ? (
                <EmptyState
                  title="No AI diagnoses in your lab yet"
                  description="Run a monitoring scan or simulate a lab fault above to test detection in your assigned lab."
                />
              ) : (
                scoped.recentAiDiagnoses.map((issue) => (
                  <div
                    key={issue.id}
                    className="rounded-lg border border-[#E2EAF3] bg-[#F8FBFF] p-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/lab-technician/issue-solution?issueId=${encodeURIComponent(issue.id)}`}
                          className="font-mono font-semibold text-[#123F68] hover:text-[#0D9EAA]"
                        >
                          {issue.computerId}
                        </Link>
                        <span className="rounded bg-[#E6F7F8] px-1.5 py-0.5 text-[10px] font-semibold text-[#0D9EAA]">
                          AI Detected
                        </span>
                        <span className="rounded bg-[#123F68]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#123F68]">
                          {formatCategoryLabel(issue.category)}
                        </span>
                      </div>
                      <span className="capitalize text-[11px] font-medium text-[#64748B]">
                        {issue.diagnostic?.confidence} confidence · {issue.diagnostic?.processingState}
                      </span>
                    </div>
                    <p className="mt-1.5 font-semibold text-[#183153]">{issue.title}</p>
                    <p className="mt-0.5 text-[#64748B]">
                      <strong>Cause:</strong> {issue.diagnostic?.suggestedCause}
                    </p>
                    <p className="mt-0.5 text-[#64748B]">
                      <strong>Next Action:</strong> {issue.diagnostic?.suggestedSteps[0]}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <div className="xl:col-span-5">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Assigned Lab Workstations</CardTitle>
              <CardDescription>
                Simulated telemetry snapshot for {scoped.assignedLab?.name ?? 'assigned lab'}.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {scoped.labComputers.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    title="No workstations registered"
                    description="Register workstations inside Lab Systems."
                  />
                </div>
              ) : (
                <div className="ui-table-wrap">
                  <table className="w-full min-w-[380px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#E2EAF3] bg-[#F8FBFF] font-semibold uppercase tracking-wider text-[#64748B]">
                        <th className="ui-table-th">Computer</th>
                        <th className="ui-table-th">Telemetry (Sim.)</th>
                        <th className="ui-table-th">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2EAF3]">
                      {scoped.labComputers.map((pc) => (
                        <tr key={pc.id}>
                          <td className="ui-table-td font-mono text-xs font-semibold text-[#123F68]">
                            {pc.id}
                            <p className="font-sans text-[11px] font-normal text-[#64748B]">
                              {pc.seatLabel}
                            </p>
                          </td>
                          <td className="ui-table-td text-[11px] text-[#64748B]">
                            CPU {pc.telemetry.cpuUsagePercent ?? '--'}% · RAM{' '}
                            {pc.telemetry.memoryUsagePercent ?? '--'}%
                          </td>
                          <td className="ui-table-td text-xs capitalize">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                pc.status === 'online'
                                  ? 'bg-[#16A36A]/10 text-[#16A36A]'
                                  : pc.status === 'offline'
                                    ? 'bg-[#DC4545]/10 text-[#DC4545]'
                                    : 'bg-[#F59E0B]/15 text-[#B45309]'
                              }`}
                            >
                              {pc.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Row 2: Software Approvals + Hardware Alerts in Assigned Lab */}
      <div className="ui-grid grid-cols-1 xl:grid-cols-12">
        <div className="xl:col-span-6">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Software Issues Pending Approval</CardTitle>
              <CardDescription>
                AI-diagnosed software recommendations awaiting direct decision in {scoped.assignedLab?.code}.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {scoped.softwarePendingApproval.length === 0 ? (
                <EmptyState
                  title="No pending software approvals"
                  description="All software issues in your assigned lab are decided."
                />
              ) : (
                scoped.softwarePendingApproval.map((sw) => (
                  <div
                    key={sw.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2EAF3] bg-[#F8FBFF] p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#183153]">
                        <span className="font-mono text-[#123F68]">{sw.computerId}</span> · {sw.title}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        {sw.source === 'AI_DETECTED' ? 'AI Detected' : 'User Reported'} · Pending single-role Approve/Reject
                      </p>
                    </div>
                    <Link
                      to={`/lab-technician/issue-solution?issueId=${encodeURIComponent(sw.id)}`}
                      className="rounded-md bg-[#0D9EAA] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0A848F]"
                    >
                      Review →
                    </Link>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <div className="xl:col-span-6">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Hardware Alerts ({scoped.assignedLab?.code})</CardTitle>
              <CardDescription>
                Hardware faults requiring hands-on bench inspection (no approval actions).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {scoped.hardwareAlerts.length === 0 ? (
                <EmptyState
                  title="No hardware alerts in assigned lab"
                  description="Suspected hardware issues in your assigned lab appear here."
                />
              ) : (
                scoped.hardwareAlerts.map((hw) => (
                  <div
                    key={hw.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2EAF3] bg-[#F8FBFF] p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#183153]">
                        <span className="font-mono text-[#123F68]">{hw.computerId}</span> · {hw.title}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        Physical Inspection: {hw.physicalInspection?.status ?? 'Not Started'}
                      </p>
                    </div>
                    <Link
                      to={`/lab-technician/issue-solution?issueId=${encodeURIComponent(hw.id)}`}
                      className="rounded-md border border-[#E2EAF3] bg-white px-2.5 py-1 text-[11px] font-medium text-[#183153] hover:bg-[#F3F7FC]"
                    >
                      Inspect →
                    </Link>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
