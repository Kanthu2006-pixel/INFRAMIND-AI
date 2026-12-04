import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { FacultyLabOverviewCard } from '../components/dashboard/faculty/FacultyLabOverviewCard'
import { FacultyQuickActionsCard } from '../components/dashboard/faculty/FacultyQuickActionsCard'
import { FacultyReportedIssuesCard } from '../components/dashboard/faculty/FacultyReportedIssuesCard'
import { StatCard } from '../components/dashboard/StatCard'
import {
  AlertTriangleIcon,
  CalendarIcon,
  CheckCircleIcon,
  MonitorIcon,
  RefreshCwIcon,
} from '../components/icons/DashboardIcons'
import { PageContainer } from '../components/ui/PageContainer'
import { SectionHeader } from '../components/ui/SectionHeader'
import {
  ErrorBanner,
  LoadingState,
  SimulatedDataBanner,
} from '../components/ui/WorkspaceStateNotice'
import { useLabData } from '../context/useLabData'

function formatCurrentDate(date: Date): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date)
  } catch {
    return date.toDateString()
  }
}

export function FacultyDashboardPage() {
  const { dataset, isLoading, error, refreshDataset, clearError } = useLabData()
  const [currentDate] = useState(() => new Date())

  const facultyStats = useMemo(() => {
    const computers = dataset?.computers ?? []
    const labs = dataset?.labs ?? []
    const issues = dataset?.issues ?? []

    const onlineComputers = computers.filter((c) => c.status === 'online').length
    const readyLabs = labs.filter((lab) => {
      const labComputers = computers.filter((c) => c.labId === lab.id)
      return labComputers.every((c) => c.status === 'online')
    }).length

    const facultyIssues = issues.filter((i) => i.reportedByRole === 'Faculty')
    const openFacultyIssues = facultyIssues.filter(
      (i) => i.status !== 'resolved',
    ).length
    const resolvedFacultyIssues = facultyIssues.filter(
      (i) => i.status === 'resolved',
    ).length

    return {
      totalComputers: computers.length,
      onlineComputers,
      totalLabs: labs.length,
      readyLabs,
      facultyIssues,
      openFacultyIssues,
      resolvedFacultyIssues,
    }
  }, [dataset])

  if (isLoading && !dataset) {
    return (
      <PageContainer>
        <LoadingState label="Loading Faculty laboratory readiness overview..." />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <div className="space-y-3">
        <SectionHeader
          eyebrow="Faculty Workspace"
          title="Faculty Dashboard"
          description="Check laboratory computer readiness before classes, report workstation problems, and track repair progress."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <span className="ui-control inline-flex items-center gap-1.5 border border-slate-200 bg-white px-3 text-[length:var(--font-xs)] font-medium text-slate-700 shadow-2xs">
                <CalendarIcon className="h-3.5 w-3.5 text-slate-400" />
                <span>{formatCurrentDate(currentDate)}</span>
              </span>

              <button
                type="button"
                onClick={() => void refreshDataset()}
                className="ui-control inline-flex cursor-pointer items-center gap-1.5 border border-slate-200 bg-white px-3 text-[length:var(--font-xs)] font-medium text-slate-700 shadow-2xs hover:bg-slate-50"
              >
                <RefreshCwIcon className="h-3.5 w-3.5" />
                <span>Refresh</span>
              </button>

              <Link
                to="/faculty/issue-solution?action=report"
                className="ui-control inline-flex items-center bg-blue-600 px-3.5 text-[length:var(--font-xs)] font-medium text-white shadow-2xs hover:bg-blue-700"
              >
                Report an Issue
              </Link>
            </div>
          }
        />

        <SimulatedDataBanner context="Displaying simulated laboratory readiness and prototype issue tracking data." />
      </div>

      {error ? (
        <ErrorBanner message={error} onRetry={() => void refreshDataset()} onDismiss={clearError} />
      ) : null}

      {/* Overview cards */}
      <section aria-label="Faculty overview metrics" className="ui-stat-grid">
        <StatCard
          title="Available Lab Computers"
          value={facultyStats.onlineComputers}
          icon={<MonitorIcon className="h-5 w-5" />}
          statusLabel={`of ${facultyStats.totalComputers} sample units`}
          tone="success"
          description="Simulated status"
        />
        <StatCard
          title="Laboratories Fully Ready"
          value={facultyStats.readyLabs}
          icon={<CheckCircleIcon className="h-5 w-5" />}
          statusLabel={`of ${facultyStats.totalLabs} campus labs`}
          tone="neutral"
          description="All seats online"
        />
        <StatCard
          title="Open Faculty Reports"
          value={facultyStats.openFacultyIssues}
          icon={<AlertTriangleIcon className="h-5 w-5" />}
          statusLabel="Active Triage"
          tone={facultyStats.openFacultyIssues > 0 ? 'warning' : 'success'}
          description="Submitted by Faculty"
        />
        <StatCard
          title="Resolved Reports"
          value={facultyStats.resolvedFacultyIssues}
          icon={<CheckCircleIcon className="h-5 w-5" />}
          statusLabel="Completed"
          tone="success"
          description="Faculty reports"
        />
      </section>

      {/* Lab readiness + Quick actions */}
      <div className="ui-grid grid-cols-1 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <FacultyLabOverviewCard
            labs={dataset?.labs ?? []}
            computers={dataset?.computers ?? []}
            issues={dataset?.issues ?? []}
          />
        </div>
        <div className="xl:col-span-1">
          <FacultyQuickActionsCard />
        </div>
      </div>

      {/* Faculty reported issues */}
      <FacultyReportedIssuesCard issues={facultyStats.facultyIssues} />
    </PageContainer>
  )
}
