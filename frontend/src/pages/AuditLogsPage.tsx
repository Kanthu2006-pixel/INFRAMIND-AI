import { useMemo, useState } from 'react'
import { ClockIcon, RefreshCwIcon } from '../components/icons/DashboardIcons'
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
import type { ApprovedRole, AuditEventType, AuditLogRecord } from '../types/labContract'
import type { RoleId } from '../types/navigation'

interface AuditLogsPageProps {
  roleId: Exclude<RoleId, 'faculty'>
}

const ROLE_LABELS: Record<Exclude<RoleId, 'faculty'>, ApprovedRole> = {
  'super-admin': 'Super Admin',
  'lab-technician': 'Lab Technician',
}

const EVENT_LABELS: Record<AuditEventType, string> = {
  monitoring_cycle_run: 'Monitoring Scan',
  ai_issue_detected: 'AI Fault Detected',
  issue_reported: 'User Reported',
  issue_assigned: 'Issue Assigned',
  issue_status_updated: 'Status Updated',
  issue_verified: 'Issue Verification Passed',
  issue_verification_failed: 'Issue Verification Failed',
  diagnostic_evaluated: 'Diagnostic Evaluated',
  diagnostic_state_updated: 'Diagnostic State Updated',
  software_approved: 'Software Approved',
  software_rejected: 'Software Rejected',
  physical_inspection_updated: 'Physical Inspection',
  computer_registered: 'Computer Registered',
  computers_bulk_imported: 'Computers Bulk Imported',
  computer_status_updated: 'Computer Updated',
  user_created: 'User Created',
  user_updated: 'User Updated',
  settings_updated: 'Settings Updated',
}

function getSafeTargetLabel(entry: AuditLogRecord): string {
  switch (entry.targetType) {
    case 'monitoring':
      return 'AI Monitoring Cycle'
    case 'issue':
      return 'Workstation Issue'
    case 'computer':
      return entry.targetId
    case 'user':
      return 'Staff Record'
    case 'settings':
      return 'Workspace Settings'
  }
}

export function AuditLogsPage({ roleId }: AuditLogsPageProps) {
  const { dataset, isLoading, error, refreshDataset, clearError } = useLabData()
  const [searchQuery, setSearchQuery] = useState('')
  const [eventFilter, setEventFilter] = useState<'all' | AuditEventType>('all')
  const [actorFilter, setActorFilter] = useState('all')

  const roleLabel = ROLE_LABELS[roleId]

  const filteredLogs = useMemo(() => {
    if (!dataset) return []
    const q = searchQuery.trim().toLowerCase()
    return dataset.auditLogs.filter((entry) => {
      if (eventFilter !== 'all' && entry.eventType !== eventFilter) return false
      if (actorFilter !== 'all' && entry.actorRole !== actorFilter) return false
      if (!q) return true
      return (
        getSafeTargetLabel(entry).toLowerCase().includes(q) ||
        entry.actorName.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q)
      )
    })
  }, [actorFilter, dataset, eventFilter, searchQuery])

  if (isLoading && !dataset) {
    return (
      <PageContainer>
        <LoadingState label="Loading INFRAMIND AI prototype audit history..." />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <SectionHeader
        eyebrow={`INFRAMIND AI · ${roleLabel}`}
        title="Audit Logs"
        description="Chronological activity and audit trail of issues, diagnostics, software decisions, physical inspections, and system updates."
        actions={
          <button
            type="button"
            onClick={() => void refreshDataset()}
            className="ui-control inline-flex cursor-pointer items-center gap-1.5 border border-[#E2EAF3] bg-white px-3.5 text-[length:var(--font-xs)] font-medium text-[#183153] shadow-2xs hover:bg-[#F3F7FC]"
          >
            <RefreshCwIcon className="h-3.5 w-3.5" />
            <span>Refresh logs</span>
          </button>
        }
      />

      <SimulatedDataBanner context="Audit entries reflect seeded demonstration events plus actions performed in this browser session." />

      {error ? (
        <ErrorBanner
          message={error}
          onRetry={() => void refreshDataset()}
          onDismiss={clearError}
        />
      ) : null}

      <Card>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="audit-search"
              className="block text-[length:var(--font-xs)] font-medium text-[#64748B]"
            >
              Search audit entries
            </label>
            <input
              id="audit-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Computer, actor, summary..."
              className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] placeholder:text-[#64748B]/70 focus:border-[#0D9EAA] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="audit-event-filter"
              className="block text-[length:var(--font-xs)] font-medium text-[#64748B]"
            >
              Event type
            </label>
            <select
              id="audit-event-filter"
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value as 'all' | AuditEventType)}
              className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
            >
              <option value="all">All event types</option>
              {Object.entries(EVENT_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="audit-actor-filter"
              className="block text-[length:var(--font-xs)] font-medium text-[#64748B]"
            >
              Actor role
            </label>
            <select
              id="audit-actor-filter"
              value={actorFilter}
              onChange={(e) => setActorFilter(e.target.value)}
              className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
            >
              <option value="all">All roles</option>
              <option value="Monitoring Agent">Monitoring Agent</option>
              <option value="Super Admin">Super Admin</option>
              <option value="Lab Technician">Lab Technician</option>
              <option value="Faculty">Faculty</option>
              <option value="System Demo">System Demo</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex items-center justify-between gap-2">
          <div>
            <CardTitle>Recorded Events</CardTitle>
            <CardDescription>Newest events appear first.</CardDescription>
          </div>
          <span className="rounded-md bg-[#F3F7FC] px-2.5 py-1 text-[length:var(--font-2xs)] font-medium text-[#64748B]">
            {filteredLogs.length} entries
          </span>
        </CardHeader>

        <CardContent className="p-0">
          {filteredLogs.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No matching audit records"
                description="Try clearing search or filter criteria to inspect recorded activity."
              />
            </div>
          ) : (
            <div className="ui-table-wrap">
              <table className="w-full min-w-[540px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#E2EAF3] bg-[#F8FBFF] font-semibold uppercase tracking-wider text-[#64748B]">
                    <th scope="col" className="ui-table-th">
                      Timestamp
                    </th>
                    <th scope="col" className="ui-table-th">
                      Event
                    </th>
                    <th scope="col" className="ui-table-th">
                      Actor
                    </th>
                    <th scope="col" className="ui-table-th">
                      Category
                    </th>
                    <th scope="col" className="ui-table-th">
                      Summary
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2EAF3]">
                  {filteredLogs.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#F3F7FC]/70">
                      <td className="ui-table-td whitespace-nowrap text-[length:var(--font-xs)] text-[#64748B]">
                        <span className="inline-flex items-center gap-1">
                          <ClockIcon className="h-3 w-3 text-[#64748B]" />
                          {entry.timestamp}
                        </span>
                      </td>
                      <td className="ui-table-td whitespace-nowrap">
                        <span className="rounded-md bg-[#E6F7F8] px-2 py-0.5 text-[length:var(--font-2xs)] font-medium text-[#123F68]">
                          {EVENT_LABELS[entry.eventType]}
                        </span>
                      </td>
                      <td className="ui-table-td whitespace-nowrap text-[length:var(--font-xs)]">
                        <p className="font-medium text-[#183153]">{entry.actorName}</p>
                        <p className="text-[#64748B]">{entry.actorRole}</p>
                      </td>
                      <td className="ui-table-td whitespace-nowrap text-[length:var(--font-xs)] font-medium text-[#123F68]">
                        {getSafeTargetLabel(entry)}
                      </td>
                      <td className="ui-table-td text-[length:var(--font-xs)] leading-5 text-[#183153]">
                        {entry.summary}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </PageContainer>
  )
}
