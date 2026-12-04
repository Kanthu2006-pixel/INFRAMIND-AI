import { useMemo, useState } from 'react'
import { AssignedIssuesCard } from '../components/dashboard/lab-technician/AssignedIssuesCard'
import { ComputerOverviewCard } from '../components/dashboard/lab-technician/ComputerOverviewCard'
import { TechQuickActionsCard } from '../components/dashboard/lab-technician/TechQuickActionsCard'
import { TechRecentActivityCard } from '../components/dashboard/lab-technician/TechRecentActivityCard'
import { TroubleshootingOverviewCard } from '../components/dashboard/lab-technician/TroubleshootingOverviewCard'
import { StatCard } from '../components/dashboard/StatCard'
import {
  CalendarIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  ClockIcon,
  RefreshCwIcon,
} from '../components/icons/DashboardIcons'
import { WrenchIcon } from '../components/icons/NavIcons'
import { PageContainer } from '../components/ui/PageContainer'
import { SectionHeader } from '../components/ui/SectionHeader'
import { LAB_TECHNICIAN_DEMO_SNAPSHOTS } from '../data/labTechnicianDashboardData'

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

function formatTimeStamp(date: Date): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(date)
  } catch {
    return date.toTimeString().slice(0, 8)
  }
}

export function LabTechnicianDashboardPage() {
  const [snapshotIndex, setSnapshotIndex] = useState(0)
  const [lastRefreshedAt, setLastRefreshedAt] = useState(() => new Date())

  const snapshot = LAB_TECHNICIAN_DEMO_SNAPSHOTS[snapshotIndex]

  const stats = useMemo(() => {
    const totalAssigned = snapshot.assignedIssues.length
    const pendingCount = snapshot.assignedIssues.filter(
      (issue) => issue.status === 'pending',
    ).length
    const inProgressCount = snapshot.assignedIssues.filter(
      (issue) => issue.status === 'in-progress',
    ).length
    const resolvedCount = snapshot.assignedIssues.filter(
      (issue) => issue.status === 'resolved',
    ).length
    const highPriorityCount = snapshot.assignedIssues.filter(
      (issue) => issue.priority === 'high' && issue.status !== 'resolved',
    ).length

    return {
      totalAssigned,
      pendingCount,
      inProgressCount,
      resolvedCount,
      highPriorityCount,
    }
  }, [snapshot])

  const handleRefreshDemoData = () => {
    setSnapshotIndex((prev) => (prev + 1) % LAB_TECHNICIAN_DEMO_SNAPSHOTS.length)
    setLastRefreshedAt(new Date())
  }

  return (
    <PageContainer>
      {/* A. Welcome section */}
      <div className="space-y-3">
        <SectionHeader
          eyebrow="Lab Technician Workspace"
          title="Lab Technician Dashboard"
          description="Track assigned laboratory computer issues, inspect workstation status by lab, and review sample troubleshooting progress."
          actions={
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-2xs">
                <CalendarIcon className="h-3.5 w-3.5 text-slate-400" />
                <span>{formatCurrentDate(lastRefreshedAt)}</span>
              </span>

              <button
                type="button"
                onClick={handleRefreshDemoData}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-600 px-3.5 py-2 text-xs font-medium text-white shadow-2xs hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                <RefreshCwIcon className="h-3.5 w-3.5" />
                <span>Refresh demo data</span>
              </button>
            </div>
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 font-medium text-blue-700">
              Demo Mode
            </span>
            <span>
              Displaying <strong className="font-medium text-slate-800">{snapshot.snapshotLabel}</strong> — demonstration data only; live diagnostics and repair execution are not active.
            </span>
          </div>
          <span className="text-slate-500">
            Last refreshed: {formatTimeStamp(lastRefreshedAt)}
          </span>
        </div>
      </div>

      {/* B. Overview cards */}
      <section aria-label="Technician issue statistics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Assigned Issues"
          value={stats.totalAssigned}
          icon={<ClipboardListIcon className="h-5 w-5" />}
          statusLabel={`${stats.highPriorityCount} High Priority`}
          tone="neutral"
          description="Sample queue"
        />
        <StatCard
          title="Pending Issues"
          value={stats.pendingCount}
          icon={<ClockIcon className="h-5 w-5" />}
          statusLabel="Awaiting Triage"
          tone="warning"
          description="Demo queue"
        />
        <StatCard
          title="Issues In Progress"
          value={stats.inProgressCount}
          icon={<WrenchIcon className="h-5 w-5" />}
          statusLabel="Under Review"
          tone="neutral"
          description="Sample diagnostics"
        />
        <StatCard
          title="Resolved Issues"
          value={stats.resolvedCount}
          icon={<CheckCircleIcon className="h-5 w-5" />}
          statusLabel="Completed (Demo)"
          tone="success"
          description="Current shift sample"
        />
      </section>

      {/* C. Assigned Issues */}
      <AssignedIssuesCard issues={snapshot.assignedIssues} />

      {/* D. Computer Overview & G. Quick Actions */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <ComputerOverviewCard groups={snapshot.groupedComputers} />
        </div>
        <div className="xl:col-span-1">
          <TechQuickActionsCard />
        </div>
      </div>

      {/* E. Troubleshooting Overview & F. Recent Activity */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <TroubleshootingOverviewCard cases={snapshot.troubleshootingCases} />
        </div>
        <div className="xl:col-span-1">
          <TechRecentActivityCard events={snapshot.recentActivity} />
        </div>
      </div>
    </PageContainer>
  )
}
