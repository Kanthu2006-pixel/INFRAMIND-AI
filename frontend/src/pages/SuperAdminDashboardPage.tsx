import { useMemo, useState } from 'react'
import { LaboratoryOverviewCard } from '../components/dashboard/LaboratoryOverviewCard'
import { RecentActivityCard } from '../components/dashboard/RecentActivityCard'
import { RecentIssuesCard } from '../components/dashboard/RecentIssuesCard'
import { StatCard } from '../components/dashboard/StatCard'
import { SystemHealthCard } from '../components/dashboard/SystemHealthCard'
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  MonitorIcon,
  RefreshCwIcon,
  WifiOffIcon,
} from '../components/icons/DashboardIcons'
import { PageContainer } from '../components/ui/PageContainer'
import { SectionHeader } from '../components/ui/SectionHeader'
import { SUPER_ADMIN_DEMO_SNAPSHOTS } from '../data/superAdminDashboardData'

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
      {/* Welcome heading */}
      <div className="space-y-2.5">
        <SectionHeader
          eyebrow="INFRAMIND AI · Detect · Diagnose · Resolve"
          title="Welcome, Super Admin"
          description="Monitor registered laboratory computers, system connectivity, and active incidents across campus."
          actions={
            <button
              type="button"
              onClick={handleRefreshDemoData}
              className="ui-control inline-flex cursor-pointer items-center gap-1.5 bg-[#0D9EAA] px-3.5 text-[length:var(--font-xs)] font-semibold text-white shadow-2xs hover:bg-[#0A848F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9EAA] focus-visible:ring-offset-2"
            >
              <RefreshCwIcon className="h-3.5 w-3.5" />
              <span>Refresh demo data</span>
            </button>
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2EAF3] bg-white px-3.5 py-2 text-[length:var(--font-xs)] text-[#64748B]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md bg-[#E6F7F8] px-2 py-0.5 font-semibold text-[#123F68]">
              Demo Mode
            </span>
            <span>
              <strong className="font-medium text-[#183153]">{snapshot.snapshotLabel}</strong> — simulated laboratory status (no live backend connected).
            </span>
          </div>
          <span>Last refreshed: {formatTimeStamp(lastRefreshedAt)}</span>
        </div>
      </div>

      {/* Horizontal statistic cards */}
      <section aria-label="Super Admin overview statistics" className="ui-stat-grid">
        <StatCard
          title="Total Computers"
          value={stats.totalComputers}
          icon={<MonitorIcon className="h-5 w-5" />}
          statusLabel={`${snapshot.laboratories.length} Laboratories`}
          tone="neutral"
          description="Registered"
        />
        <StatCard
          title="Online Computers"
          value={stats.onlineComputers}
          icon={<CheckCircleIcon className="h-5 w-5" />}
          statusLabel={`${stats.onlineRate}% Online`}
          tone="success"
          description="Operational"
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
          description="Across labs"
        />
      </section>

      {/* Two-column middle row: Laboratory Overview + System Health */}
      <div className="ui-grid grid-cols-1 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <LaboratoryOverviewCard laboratories={snapshot.laboratories} />
        </div>
        <div className="xl:col-span-5">
          <SystemHealthCard components={snapshot.systemHealth} />
        </div>
      </div>

      {/* Two-column bottom row: Recent Issues + Recent Activity */}
      <div className="ui-grid grid-cols-1 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <RecentIssuesCard issues={snapshot.recentIssues} />
        </div>
        <div className="xl:col-span-5">
          <RecentActivityCard events={snapshot.recentActivity} />
        </div>
      </div>
    </PageContainer>
  )
}
