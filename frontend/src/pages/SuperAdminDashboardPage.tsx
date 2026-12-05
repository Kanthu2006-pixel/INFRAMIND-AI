import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { LaboratoryOverviewCard } from '../components/dashboard/LaboratoryOverviewCard'
import { StatCard } from '../components/dashboard/StatCard'
import {
  AlertTriangleIcon,
  ClockIcon,
  MonitorIcon,
  RefreshCwIcon,
  WifiOffIcon,
} from '../components/icons/DashboardIcons'
import { ActivityIcon } from '../components/icons/NavIcons'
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

export function SuperAdminDashboardPage() {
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

  const [scanNotice, setScanNotice] = useState<string | null>(null)
  const actorName = session?.displayName || 'A. Sharma'

  const derived = useMemo(() => {
    const labs = dataset?.labs ?? []
    const computers = dataset?.computers ?? []
    const issues = dataset?.issues ?? []
    const detectionHistory = dataset?.detectionHistory ?? []
    const auditLogs = dataset?.auditLogs ?? []

    const totalComputers = computers.length
    const onlineComputers = computers.filter((c) => c.status === 'online').length
    const offlineComputers = computers.filter((c) => c.status !== 'online').length

    const aiDetectedIssues = issues.filter((i) => i.source === 'AI_DETECTED')
    const activeAiDetected = aiDetectedIssues.filter((i) => i.status !== 'resolved')
    const computersWithDetectedSet = new Set(
      activeAiDetected.map((i) => i.computerId),
    )

    const softwarePendingApproval = issues.filter(
      (i) => i.category === 'software' && (i.softwareApproval?.status ?? 'pending') === 'pending',
    )

    const hardwareAlerts = issues.filter(
      (i) => i.category === 'hardware' && i.status !== 'resolved',
    )

    const labSummaries = labs.map((lab) => {
      const labUnits = computers.filter((c) => c.labId === lab.id)
      const labIssues = issues.filter(
        (i) => i.labId === lab.id && i.status !== 'resolved',
      )
      return {
        id: lab.id,
        name: lab.name,
        location: lab.location,
        totalComputers: labUnits.length,
        onlineComputers: labUnits.filter((c) => c.status === 'online').length,
        offlineComputers: labUnits.filter((c) => c.status !== 'online').length,
        issueCount: labIssues.length,
      }
    })

    return {
      totalComputers,
      onlineComputers,
      offlineComputers,
      computersWithDetectedCount: computersWithDetectedSet.size,
      activeAiCount: activeAiDetected.length,
      softwarePendingCount: softwarePendingApproval.length,
      aiDetectedIssues: aiDetectedIssues.slice(0, 6),
      hardwareAlerts: hardwareAlerts.slice(0, 5),
      labSummaries,
      latestRun: detectionHistory[0] ?? null,
      recentAudits: auditLogs.slice(0, 5),
    }
  }, [dataset])

  const handleRunScan = async () => {
    const ok = await runMonitoringCycle('manual_scan', actorName)
    if (ok) {
      setScanNotice('Simulated AI monitoring scan completed across registered computers.')
    }
  }

  const handleSimulatePreset = async (preset: 'software_fault' | 'hardware_fault') => {
    const ok = await simulateAbnormalCondition(preset, actorName)
    if (ok) {
      setScanNotice(
        preset === 'software_fault'
          ? 'Simulated abnormal software telemetry injected and evaluated into an AI_DETECTED issue.'
          : 'Simulated hardware sensor alert injected and routed to assigned technician and Super Admin.',
      )
    }
  }

  if (isLoading && !dataset) {
    return (
      <PageContainer>
        <LoadingState label="Loading INFRAMIND AI campus monitoring overview..." />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <div className="space-y-2.5">
        <SectionHeader
          eyebrow="INFRAMIND AI · Detect · Diagnose · Resolve"
          title="Welcome, Super Admin"
          description="Autonomous AI monitoring overview, detected software/hardware issues, and campus laboratory health."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isMutating}
                onClick={() => void handleSimulatePreset('software_fault')}
                className="ui-control inline-flex cursor-pointer items-center border border-[#E2EAF3] bg-white px-3 text-[length:var(--font-xs)] font-medium text-[#183153] hover:bg-[#F3F7FC] disabled:opacity-60"
              >
                Simulate Software Fault
              </button>
              <button
                type="button"
                disabled={isMutating}
                onClick={() => void handleSimulatePreset('hardware_fault')}
                className="ui-control inline-flex cursor-pointer items-center border border-[#E2EAF3] bg-white px-3 text-[length:var(--font-xs)] font-medium text-[#183153] hover:bg-[#F3F7FC] disabled:opacity-60"
              >
                Simulate Hardware Fault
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

        <SimulatedDataBanner context="Telemetry collection and fault detection run on local prototype simulation rules (no live host monitoring agents connected)." />
      </div>

      {error ? (
        <ErrorBanner
          message={error}
          onRetry={() => void refreshDataset()}
          onDismiss={clearError}
        />
      ) : null}

      {scanNotice ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#0D9EAA]/30 bg-[#E6F7F8]/60 px-4 py-2.5 text-xs font-medium text-[#123F68]">
          <span>{scanNotice}</span>
          <button
            type="button"
            onClick={() => setScanNotice(null)}
            className="cursor-pointer hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Required Super Admin Overview KPIs */}
      <section aria-label="Super Admin overview statistics" className="ui-stat-grid">
        <StatCard
          title="Total Computers"
          value={derived.totalComputers}
          icon={<MonitorIcon className="h-5 w-5" />}
          statusLabel={`${derived.labSummaries.length} Laboratories`}
          tone="neutral"
          description="Registered units"
        />
        <StatCard
          title="Computers with Detected Issues"
          value={derived.computersWithDetectedCount}
          icon={<AlertTriangleIcon className="h-5 w-5" />}
          statusLabel={`${derived.activeAiCount} AI Detected`}
          tone={derived.computersWithDetectedCount > 0 ? 'danger' : 'success'}
          description="Active faults"
        />
        <StatCard
          title="Online / Offline (Demo)"
          value={`${derived.onlineComputers} / ${derived.offlineComputers}`}
          icon={<WifiOffIcon className="h-5 w-5" />}
          statusLabel="Simulated telemetry"
          tone={derived.offlineComputers > 0 ? 'warning' : 'success'}
          description="Online / Unavailable"
        />
        <StatCard
          title="Software Issues Pending Approval"
          value={derived.softwarePendingCount}
          icon={<ClockIcon className="h-5 w-5" />}
          statusLabel="Direct Approve/Reject"
          tone={derived.softwarePendingCount > 0 ? 'warning' : 'success'}
          description="Software queue"
        />
      </section>

      {/* Row 1: Recent AI Detections + Hardware Alerts */}
      <div className="ui-grid grid-cols-1 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <Card className="h-full">
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Recent AI Detections</CardTitle>
                <CardDescription>
                  Issues automatically generated from computer telemetry and rule-based diagnostics.
                </CardDescription>
              </div>
              <Link
                to="/super-admin/issue-solution"
                className="text-[length:var(--font-xs)] font-semibold text-[#0D9EAA] hover:text-[#0A848F]"
              >
                Open AI Queue →
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {derived.aiDetectedIssues.length === 0 ? (
                <div className="p-5">
                  <EmptyState
                    title="No AI-detected faults yet"
                    description="Run a monitoring scan or simulate an abnormal computer condition above."
                  />
                </div>
              ) : (
                <div className="ui-table-wrap">
                  <table className="w-full min-w-[520px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#E2EAF3] bg-[#F8FBFF] font-semibold uppercase tracking-wider text-[#64748B]">
                        <th className="ui-table-th">Computer</th>
                        <th className="ui-table-th">Detected Condition &amp; Diagnosis</th>
                        <th className="ui-table-th">Category</th>
                        <th className="ui-table-th">Confidence</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2EAF3]">
                      {derived.aiDetectedIssues.map((issue) => (
                        <tr key={issue.id} className="hover:bg-[#F3F7FC]/70">
                          <td className="ui-table-td">
                            <Link
                              to={`/super-admin/issue-solution?issueId=${encodeURIComponent(issue.id)}`}
                              className="font-mono text-xs font-semibold text-[#123F68] hover:text-[#0D9EAA]"
                            >
                              {issue.computerId}
                            </Link>
                            <p className="text-[11px] text-[#64748B]">{issue.labName}</p>
                          </td>
                          <td className="ui-table-td text-xs text-[#183153]">
                            <p className="font-medium">{issue.title}</p>
                            <p className="text-[11px] text-[#64748B]">
                              <span className="font-semibold text-[#0D9EAA]">AI Detected</span> ·{' '}
                              {issue.detectedAt ?? issue.reportedAt}
                            </p>
                          </td>
                          <td className="ui-table-td whitespace-nowrap text-[11px] font-semibold">
                            <span
                              className={`rounded-full px-2 py-0.5 ${
                                issue.category === 'software'
                                  ? 'bg-[#E6F7F8] text-[#0D9EAA]'
                                  : 'bg-[#123F68]/10 text-[#123F68]'
                              }`}
                            >
                              {formatCategoryLabel(issue.category)}
                            </span>
                          </td>
                          <td className="ui-table-td whitespace-nowrap text-[11px] capitalize text-[#64748B]">
                            {issue.diagnostic?.confidence ?? 'moderate'}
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

        <div className="xl:col-span-5">
          <Card className="h-full">
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Hardware Alerts</CardTitle>
                <CardDescription>
                  Suspected physical faults routed for technician inspection (no approval actions).
                </CardDescription>
              </div>
              <span className="rounded-md bg-[#F3F7FC] px-2.5 py-1 text-[11px] font-medium text-[#64748B]">
                {derived.hardwareAlerts.length} Active
              </span>
            </CardHeader>
            <CardContent className="space-y-3">
              {derived.hardwareAlerts.length === 0 ? (
                <EmptyState
                  title="No active hardware alerts"
                  description="Suspected hardware sensor or connectivity faults appear here when detected."
                />
              ) : (
                derived.hardwareAlerts.map((hw) => (
                  <div
                    key={hw.id}
                    className="rounded-lg border border-[#E2EAF3] bg-[#F8FBFF] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to={`/super-admin/issue-solution?issueId=${encodeURIComponent(hw.id)}`}
                        className="font-mono font-semibold text-[#123F68] hover:text-[#0D9EAA]"
                      >
                        {hw.computerId}
                      </Link>
                      <span className="rounded-full bg-[#123F68]/10 px-2 py-0.5 text-[11px] font-medium text-[#123F68]">
                        {hw.physicalInspection?.status ?? 'Not Started'}
                      </span>
                    </div>
                    <p className="mt-1 font-medium text-[#183153]">{hw.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#64748B]">
                      {hw.labName} · {hw.source === 'AI_DETECTED' ? 'AI Detected' : 'User Reported'}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Row 2: Laboratory Health Overview + Detection History & Activity */}
      <div className="ui-grid grid-cols-1 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <LaboratoryOverviewCard laboratories={derived.labSummaries} />
        </div>
        <div className="xl:col-span-5">
          <Card className="h-full">
            <CardHeader className="flex items-start justify-between gap-2">
              <div>
                <CardTitle>Monitoring &amp; Detection Log</CardTitle>
                <CardDescription>
                  Latest telemetry scan result and recent operational audit entries.
                </CardDescription>
              </div>
              <ActivityIcon className="h-4 w-4 text-[#0D9EAA]" />
            </CardHeader>
            <CardContent className="space-y-3">
              {derived.latestRun ? (
                <div className="rounded-lg border border-[#0D9EAA]/30 bg-[#E6F7F8]/45 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#123F68]">
                      Last Monitoring Scan · {derived.latestRun.status}
                    </span>
                    <span className="text-[11px] text-[#64748B]">{derived.latestRun.runAt}</span>
                  </div>
                  <p className="mt-1 text-[#183153]">{derived.latestRun.summary}</p>
                </div>
              ) : null}

              <ul className="divide-y divide-[#E2EAF3] text-xs">
                {derived.recentAudits.map((ev) => (
                  <li key={ev.id} className="py-2 first:pt-0 last:pb-0">
                    <p className="font-medium text-[#183153]">{ev.summary}</p>
                    <p className="mt-0.5 text-[11px] text-[#64748B]">
                      {ev.actorName} ({ev.actorRole}) · {ev.timestamp}
                    </p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
