import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { FacultyComputerAvailabilityCard } from '../components/dashboard/faculty/FacultyComputerAvailabilityCard'
import { FacultyIssueProgressCard } from '../components/dashboard/faculty/FacultyIssueProgressCard'
import { FacultyLabOverviewCard } from '../components/dashboard/faculty/FacultyLabOverviewCard'
import { FacultyReportedIssuesCard } from '../components/dashboard/faculty/FacultyReportedIssuesCard'
import { StatCard } from '../components/dashboard/StatCard'
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  MonitorIcon,
  RefreshCwIcon,
  WifiOffIcon,
} from '../components/icons/DashboardIcons'
import { PageContainer } from '../components/ui/PageContainer'
import { SectionHeader } from '../components/ui/SectionHeader'
import {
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
    const offlineComputers = computers.filter((c) => c.status !== 'online').length
    const facultyIssues = issues.filter((i) => i.reportedByRole === 'Faculty')
    const resolvedFacultyIssues = facultyIssues.filter(
      (i) => i.status === 'resolved',
    ).length

    return {
      totalComputers: computers.length,
      availableComputers,
      offlineComputers,
      totalLabs: labs.length,
      facultyIssues,
      reportedCount: facultyIssues.length,
      resolvedFacultyIssues,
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
          description="Verify laboratory computer availability before classes, report issues, and track repair progress."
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
                className="ui-control inline-flex items-center bg-[#0D9EAA] px-4 text-[length:var(--font-xs)] font-semibold text-white shadow-2xs hover:bg-[#0A848F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9EAA] focus-visible:ring-offset-2"
              >
                Report an Issue
              </Link>
            </div>
          }
        />

        <SimulatedDataBanner context="Displaying simulated laboratory readiness and prototype issue tracking data." />
      </div>

      {error ? (
        <ErrorBanner
          message={error}
          onRetry={() => void refreshDataset()}
          onDismiss={clearError}
        />
      ) : null}

      {/* Horizontal statistic cards */}
      <section aria-label="Faculty overview metrics" className="ui-stat-grid">
        <StatCard
          title="Available Computers"
          value={facultyStats.availableComputers}
          icon={<MonitorIcon className="h-5 w-5" />}
          statusLabel={`of ${facultyStats.totalComputers} sample units`}
          tone="success"
          description="Ready for class"
        />
        <StatCard
          title="Offline Computers"
          value={facultyStats.offlineComputers}
          icon={<WifiOffIcon className="h-5 w-5" />}
          statusLabel={`Across ${facultyStats.totalLabs} labs`}
          tone={facultyStats.offlineComputers > 0 ? 'warning' : 'success'}
          description="Unavailable / Maint."
        />
        <StatCard
          title="Reported Issues"
          value={facultyStats.reportedCount}
          icon={<AlertTriangleIcon className="h-5 w-5" />}
          statusLabel="Submitted by Faculty"
          tone="neutral"
          description="Total logged"
        />
        <StatCard
          title="Resolved Issues"
          value={facultyStats.resolvedFacultyIssues}
          icon={<CheckCircleIcon className="h-5 w-5" />}
          statusLabel="Completed"
          tone="success"
          description="Faculty reports"
        />
      </section>

      {/* Two-column row 1: Laboratory Overview + Computer Availability */}
      <div className="ui-grid grid-cols-1 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <FacultyLabOverviewCard
            labs={dataset?.labs ?? []}
            computers={dataset?.computers ?? []}
            issues={dataset?.issues ?? []}
          />
        </div>
        <div className="xl:col-span-5">
          <FacultyComputerAvailabilityCard computers={dataset?.computers ?? []} />
        </div>
      </div>

      {/* Two-column row 2: My Reported Issues + Issue Progress */}
      <div className="ui-grid grid-cols-1 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <FacultyReportedIssuesCard issues={facultyStats.facultyIssues} />
        </div>
        <div className="xl:col-span-5">
          <FacultyIssueProgressCard issues={facultyStats.facultyIssues} />
        </div>
      </div>
    </PageContainer>
  )
}
