import { useMemo, useState } from 'react'
import { LaboratoryOverviewCard } from '../components/dashboard/LaboratoryOverviewCard'
import { QuickActionsCard } from '../components/dashboard/QuickActionsCard'
import { RecentActivityCard } from '../components/dashboard/RecentActivityCard'
import { RecentIssuesCard } from '../components/dashboard/RecentIssuesCard'
import { StatCard } from '../components/dashboard/StatCard'
import { SystemHealthCard } from '../components/dashboard/SystemHealthCard'
import {
  AlertTriangleIcon,
  CalendarIcon,
  CheckCircleIcon,
  MonitorIcon,
  RefreshCwIcon,
  WifiOffIcon,
} from '../components/icons/DashboardIcons'
import { PageContainer } from '../components/ui/PageContainer'
import { SectionHeader } from '../components/ui/SectionHeader'
import { SUPER_ADMIN_DEMO_SNAPSHOTS } from '../data/superAdminDashboardData'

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

export function SuperAdminDashboardPage() {
  const [snapshotIndex, setSnapshotIndex] = useState(0)
  const [lastRefreshedAt, setLastRefreshedAt] = useState(() => new Date())

  const snapshot = SUPER_ADMIN_DEMO_SNAPSHOTS[snapshotIndex]

  const stats = useMemo(() => {
    const totalComputers = snapshot.laboratories.reduce(
      (sum, lab) => sum + lab.totalComputers,
      0,
    )
    const onlineComputers = snapshot.laboratories.reduce(
      (sum, lab) => sum + lab.onlineComputers,
      0,
    )
    const offlineComputers = snapshot.laboratories.reduce(
      (sum, lab) => sum + lab.offlineComputers,
      0,
    )
    const activeIssues = snapshot.laboratories.reduce(
      (sum, lab) => sum + lab.issueCount,
      0,
    )
    const labsNeedingAttention = snapshot.laboratories.filter(
      (lab) => lab.offlineComputers >= 3 || lab.issueCount >= 2,
    ).length
    const highSeverityCount = snapshot.recentIssues.filter(
      (issue) => issue.severity === 'high',
    ).length

    const onlineRate =
      totalComputers > 0 ? ((onlineComputers / totalComputers) * 100).toFixed(1) : '0.0'
    const offlineRate =
      totalComputers > 0 ? ((offlineComputers / totalComputers) * 100).toFixed(1) : '0.0'

    return {
      totalComputers,
      onlineComputers,
      offlineComputers,
      activeIssues,
      labsNeedingAttention,
      highSeverityCount,
      onlineRate,
      offlineRate,
    }
  }, [snapshot])

  const handleRefreshDemoData = () => {
    setSnapshotIndex((prev) => (prev + 1) % SUPER_ADMIN_DEMO_SNAPSHOTS.length)
    setLastRefreshedAt(new Date())
  }

  return (
    <PageContainer>
      {/* A. Welcome section */}
      <div className="space-y-3">
        <SectionHeader
          eyebrow="Super Admin Workspace"
          title="Super Admin Dashboard"
          description="Monitor registered laboratory computers, track active issues, and review campus lab readiness using local demonstration data."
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
              Displaying <strong className="font-medium text-slate-800">{snapshot.snapshotLabel}</strong> — backend, SQLite database, and live monitoring agents are not connected.
            </span>
          </div>
          <span className="text-slate-500">
            Last refreshed: {formatTimeStamp(lastRefreshedAt)}
          </span>
        </div>
      </div>

      {/* B. Overview statistics */}
      <section aria-label="Overview statistics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Registered Computers"
          value={stats.totalComputers}
          icon={<MonitorIcon className="h-5 w-5" />}
          statusLabel={`${snapshot.laboratories.length} Laboratories`}
          tone="neutral"
          description="Sample inventory"
        />
        <StatCard
          title="Online Computers"
          value={stats.onlineComputers}
          icon={<CheckCircleIcon className="h-5 w-5" />}
          statusLabel={`${stats.onlineRate}% Online`}
          tone="success"
          description="Demo availability"
        />
        <StatCard
          title="Offline Computers"
          value={stats.offlineComputers}
          icon={<WifiOffIcon className="h-5 w-5" />}
          statusLabel={`${stats.offlineRate}% Offline`}
          tone="warning"
          description={`${stats.labsNeedingAttention} labs need attention`}
        />
        <StatCard
          title="Active Issues"
          value={stats.activeIssues}
          icon={<AlertTriangleIcon className="h-5 w-5" />}
          statusLabel={`${stats.highSeverityCount} High Severity`}
          tone={stats.highSeverityCount > 0 ? 'danger' : 'warning'}
          description="Across sample labs"
        />
      </section>

      {/* C. Laboratory Overview & D. System Health */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <LaboratoryOverviewCard laboratories={snapshot.laboratories} />
        </div>
        <div className="xl:col-span-1">
          <SystemHealthCard components={snapshot.systemHealth} />
        </div>
      </div>

      {/* E. Recent Issues */}
      <RecentIssuesCard issues={snapshot.recentIssues} />

      {/* F. Recent Activity & G. Quick Actions */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RecentActivityCard events={snapshot.recentActivity} />
        </div>
        <div className="xl:col-span-1">
          <QuickActionsCard />
        </div>
      </div>
    </PageContainer>
  )
}
