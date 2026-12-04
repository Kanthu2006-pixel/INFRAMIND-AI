import { useMemo, useState } from 'react'
import { AssignedIssuesCard } from '../components/dashboard/lab-technician/AssignedIssuesCard'
import { ComputerOverviewCard } from '../components/dashboard/lab-technician/ComputerOverviewCard'
import { TechRecentActivityCard } from '../components/dashboard/lab-technician/TechRecentActivityCard'
import { TroubleshootingOverviewCard } from '../components/dashboard/lab-technician/TroubleshootingOverviewCard'
import { StatCard } from '../components/dashboard/StatCard'
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  ClockIcon,
  RefreshCwIcon,
} from '../components/icons/DashboardIcons'
import { PageContainer } from '../components/ui/PageContainer'
import { SectionHeader } from '../components/ui/SectionHeader'
import { LAB_TECHNICIAN_DEMO_SNAPSHOTS } from '../data/labTechnicianDashboardData'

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
    const pendingApprovals = snapshot.troubleshootingCases.filter(
      (item) => item.approvalStatus === 'pending-approval',
    ).length
    const computersNeedingAttention = snapshot.groupedComputers
      .flatMap((g) => g.computers)
      .filter((c) => c.computerStatus !== 'online').length
    const resolvedCount = snapshot.assignedIssues.filter(
      (issue) => issue.status === 'resolved',
    ).length
    const highPriorityCount = snapshot.assignedIssues.filter(
      (issue) => issue.priority === 'high' && issue.status !== 'resolved',
    ).length

    return {
      totalAssigned,
      pendingApprovals,
      computersNeedingAttention,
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
      {/* Welcome section */}
      <div className="space-y-2.5">
        <SectionHeader
          eyebrow="INFRAMIND AI · Detect · Diagnose · Resolve"
          title="Welcome, Lab Technician"
          description="Monitor assigned computer issues, inspect workstation health, and track repair approvals."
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
              <strong className="font-medium text-[#183153]">{snapshot.snapshotLabel}</strong> — advisory diagnostics only; no remote repair execution is active.
            </span>
          </div>
          <span>Last refreshed: {formatTimeStamp(lastRefreshedAt)}</span>
        </div>
      </div>

      {/* Horizontal statistic cards */}
      <section aria-label="Technician overview statistics" className="ui-stat-grid">
        <StatCard
          title="Assigned Issues"
          value={stats.totalAssigned}
          icon={<ClipboardListIcon className="h-5 w-5" />}
          statusLabel={`${stats.highPriorityCount} High Priority`}
          tone="neutral"
          description="Assigned queue"
        />
        <StatCard
          title="Pending Approvals"
          value={stats.pendingApprovals}
          icon={<ClockIcon className="h-5 w-5" />}
          statusLabel="Awaiting Super Admin"
          tone="warning"
          description="Repair review"
        />
        <StatCard
          title="Computers Requiring Attention"
          value={stats.computersNeedingAttention}
          icon={<AlertTriangleIcon className="h-5 w-5" />}
          statusLabel="Offline / Maintenance"
          tone={stats.computersNeedingAttention > 0 ? 'danger' : 'success'}
          description="Across sample labs"
        />
        <StatCard
          title="Resolved Issues"
          value={stats.resolvedCount}
          icon={<CheckCircleIcon className="h-5 w-5" />}
          statusLabel="Completed"
          tone="success"
          description="Current shift"
        />
      </section>

      {/* Two-column row 1: Assigned Issues + Computer Status */}
      <div className="ui-grid grid-cols-1 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <AssignedIssuesCard issues={snapshot.assignedIssues} />
        </div>
        <div className="xl:col-span-5">
          <ComputerOverviewCard groups={snapshot.groupedComputers} />
        </div>
      </div>

      {/* Two-column row 2: Pending Repair Approvals + Recent Troubleshooting Activity */}
      <div className="ui-grid grid-cols-1 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <TroubleshootingOverviewCard cases={snapshot.troubleshootingCases} />
        </div>
        <div className="xl:col-span-5">
          <TechRecentActivityCard events={snapshot.recentActivity} />
        </div>
      </div>
    </PageContainer>
  )
}
