import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { FacultyIssueProgressCard } from '../components/dashboard/faculty/FacultyIssueProgressCard'
import { FacultyLabOverviewCard } from '../components/dashboard/faculty/FacultyLabOverviewCard'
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
import { useLabData } from '../context/useLabData'

export function FacultyDashboardPage() {
  const { dataset, isLoading, error, refreshDataset, clearError } = useLabData()

  const facultyStats = useMemo(() => {
    const computers = dataset?.computers ?? []
    const labs = dataset?.labs ?? []
    const issues = dataset?.issues ?? []

    const availableComputers = computers.filter((c) => c.status === 'online').length
    const aiSoftwareIssues = issues.filter(
      (i) => i.source === 'AI_DETECTED' && i.category === 'software',
    )
    const softwarePendingApproval = issues.filter(
      (i) => i.category === 'software' && (i.softwareApproval?.status ?? 'pending') === 'pending',
    )
    const hardwareAlerts = issues.filter(
      (i) => i.category === 'hardware' && i.status !== 'resolved',
    )

    return {
      totalComputers: computers.length,
      availableComputers,
      totalLabs: labs.length,
      aiSoftwareIssues,
      softwarePendingApproval,
      hardwareAlerts,
      allIssues: issues,
    }
  }, [dataset])

  if (isLoading && !dataset) {
    return (
      <PageContainer>
        <LoadingState label="Loading INFRAMIND AI Faculty readiness overview..." />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <div className="space-y-2.5">
        <SectionHeader
          eyebrow="INFRAMIND AI · Detect · Diagnose · Resolve"
          title="Welcome, Faculty"
          description="Monitor AI-detected laboratory readiness, review/approve pending Software recommendations, and optionally report observed classroom issues."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void refreshDataset()}
                className="ui-control inline-flex cursor-pointer items-center gap-1.5 border border-[#E2EAF3] bg-white px-3 text-[length:var(--font-xs)] font-medium text-[#183153] shadow-2xs hover:bg-[#F3F7FC]"
              >
                <RefreshCwIcon className="h-3.5 w-3.5" />
                <span>Refresh</span>
              </button>

              <Link
                to="/faculty/issue-solution?action=report"
                className="ui-control inline-flex items-center border border-[#E2EAF3] bg-white px-3.5 text-[length:var(--font-xs)] font-medium text-[#183153] shadow-2xs hover:bg-[#F3F7FC]"
              >
                Report Issue (Manual)
              </Link>
            </div>
          }
        />

        <SimulatedDataBanner context="Displaying AI-detected simulated faults, software recommendations awaiting approval, and laboratory readiness." />
      </div>

      {error ? (
        <ErrorBanner
          message={error}
          onRetry={() => void refreshDataset()}
          onDismiss={clearError}
        />
      ) : null}

      {/* Required Faculty Overview Cards */}
      <section aria-label="Faculty overview metrics" className="ui-stat-grid">
        <StatCard
          title="Available Computers"
          value={facultyStats.availableComputers}
          icon={<MonitorIcon className="h-5 w-5" />}
          statusLabel={`of ${facultyStats.totalComputers} units`}
          tone="success"
          description={`Across ${facultyStats.totalLabs} labs`}
        />
        <StatCard
          title="AI-Detected Software Issues"
          value={facultyStats.aiSoftwareIssues.length}
          icon={<AlertTriangleIcon className="h-5 w-5" />}
          statusLabel="AI_DETECTED"
          tone={facultyStats.aiSoftwareIssues.length > 0 ? 'warning' : 'success'}
          description="Autonomous scans"
        />
        <StatCard
          title="Software Pending Approval"
          value={facultyStats.softwarePendingApproval.length}
          icon={<ClockIcon className="h-5 w-5" />}
          statusLabel="Direct Approve/Reject"
          tone={facultyStats.softwarePendingApproval.length > 0 ? 'warning' : 'success'}
          description="Faculty authorized"
        />
        <StatCard
          title="Hardware Alerts"
          value={facultyStats.hardwareAlerts.length}
          icon={<AlertTriangleIcon className="h-5 w-5" />}
          statusLabel="Physical Inspection"
          tone={facultyStats.hardwareAlerts.length > 0 ? 'danger' : 'success'}
          description="Technician dispatched"
        />
      </section>

      {/* Row 1: Laboratory Computer Overview + AI-Detected Software Issues */}
      <div className="ui-grid grid-cols-1 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <FacultyLabOverviewCard
            labs={dataset?.labs ?? []}
            computers={dataset?.computers ?? []}
            issues={dataset?.issues ?? []}
          />
        </div>
        <div className="xl:col-span-5">
          <Card className="h-full">
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>AI-Detected Software Issues</CardTitle>
                <CardDescription>
                  Automatically detected software issues and direct approval readiness.
                </CardDescription>
              </div>
              <Link
                to="/faculty/issue-solution"
                className="text-[length:var(--font-xs)] font-semibold text-[#0D9EAA] hover:text-[#0A848F]"
              >
                Open Queue →
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {facultyStats.aiSoftwareIssues.length === 0 ? (
                <EmptyState
                  title="No AI-detected software issues"
                  description="AI-detected software issues appear automatically here when telemetry thresholds trigger."
                />
              ) : (
                facultyStats.aiSoftwareIssues.slice(0, 5).map((sw) => (
                  <div
                    key={sw.id}
                    className="rounded-lg border border-[#E2EAF3] bg-[#F8FBFF] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-[#123F68]">
                        {sw.computerId}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                          sw.softwareApproval?.status === 'approved'
                            ? 'bg-[#16A36A]/10 text-[#16A36A]'
                            : sw.softwareApproval?.status === 'rejected'
                              ? 'bg-[#DC4545]/10 text-[#DC4545]'
                              : 'bg-[#F59E0B]/15 text-[#B45309]'
                        }`}
                      >
                        {sw.softwareApproval?.status ?? 'pending'}
                      </span>
                    </div>
                    <p className="mt-1 font-medium text-[#183153]">{sw.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#64748B]">
                      {sw.labName} · {sw.diagnostic?.suggestedCause ?? 'Advisory check'}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Row 2: Hardware Alerts & Pending Software Approvals + Issue Progress */}
      <div className="ui-grid grid-cols-1 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Software Pending Approval &amp; Hardware Alerts</CardTitle>
              <CardDescription>
                Approve/reject pending Software Issues directly or check active Hardware alerts affecting lab availability.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {facultyStats.softwarePendingApproval.slice(0, 3).map((sw) => (
                <div
                  key={sw.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2EAF3] bg-[#F8FBFF] p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#183153]">
                      <span className="font-mono text-[#123F68]">{sw.computerId}</span> ·{' '}
                      <span className="text-[#0D9EAA]">Software</span> · {sw.title}
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      {sw.source === 'AI_DETECTED' ? 'AI Detected' : 'User Reported'} · Awaiting direct single-role decision
                    </p>
                  </div>
                  <Link
                    to={`/faculty/issue-solution?issueId=${encodeURIComponent(sw.id)}`}
                    className="rounded-md bg-[#0D9EAA] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0A848F]"
                  >
                    Approve / Reject →
                  </Link>
                </div>
              ))}

              {facultyStats.hardwareAlerts.slice(0, 3).map((hw) => (
                <div
                  key={hw.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2EAF3] bg-white p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#183153]">
                      <span className="font-mono text-[#123F68]">{hw.computerId}</span> ·{' '}
                      <span className="text-[#123F68]">Hardware Alert</span> · {hw.title}
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      Physical Inspection: {hw.physicalInspection?.status ?? 'Not Started'} (Read-only visibility)
                    </p>
                  </div>
                  <Link
                    to={`/faculty/issue-solution?issueId=${encodeURIComponent(hw.id)}`}
                    className="rounded-md border border-[#E2EAF3] bg-[#F3F7FC] px-2.5 py-1 text-[11px] font-medium text-[#183153] hover:bg-[#E6F7F8]"
                  >
                    View Details →
                  </Link>
                </div>
              ))}

              {facultyStats.softwarePendingApproval.length === 0 &&
              facultyStats.hardwareAlerts.length === 0 ? (
                <EmptyState
                  title="No pending software decisions or hardware alerts"
                  description="Classrooms are currently clear."
                />
              ) : null}
            </CardContent>
          </Card>
        </div>

        <div className="xl:col-span-5">
          <FacultyIssueProgressCard issues={facultyStats.allIssues} />
        </div>
      </div>
    </PageContainer>
  )
}
