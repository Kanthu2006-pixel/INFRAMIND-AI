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
import type { ApprovedRole, AuditEventType } from '../types/labContract'
import type { RoleId } from '../types/navigation'

interface AuditLogsPageProps {
  roleId: Exclude<RoleId, 'faculty'>
}

const ROLE_LABELS: Record<Exclude<RoleId, 'faculty'>, ApprovedRole> = {
  'super-admin': 'Super Admin',
  'lab-technician': 'Lab Technician',
}

const EVENT_LABELS: Record<AuditEventType, string> = {
  issue_reported: 'Issue Reported',
  issue_assigned: 'Issue Assigned',
  issue_status_updated: 'Status Updated',
  diagnostic_evaluated: 'Diagnostic Evaluated',
  repair_requested: 'Repair Requested',
  repair_approved: 'Repair Approved',
  repair_rejected: 'Repair Rejected',
  computer_status_updated: 'Computer Updated',
  user_created: 'User Created',
  user_updated: 'User Updated',
  settings_updated: 'Settings Updated',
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
        entry.id.toLowerCase().includes(q) ||
        entry.targetId.toLowerCase().includes(q) ||
        entry.actorName.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q)
      )
    })
  }, [actorFilter, dataset, eventFilter, searchQuery])

  if (isLoading && !dataset) {
    return (
      <PageContainer>
        <LoadingState label="Loading prototype audit history..." />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <SectionHeader
        eyebrow={`${roleLabel} Workspace`}
        title="Audit Logs"
        description="Chronological activity and audit trail of issues, diagnostics, repair approvals, and administrative updates."
        actions={
          <button
            type="button"
            onClick={() => void refreshDataset()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50"
          >
            <RefreshCwIcon className="h-3.5 w-3.5" />
            <span>Refresh logs</span>
          </button>
        }
      />

      <SimulatedDataBanner context="Audit entries reflect seeded demonstration events plus actions performed in this browser session." />

      {error ? (
        <ErrorBanner message={error} onRetry={() => void refreshDataset()} onDismiss={clearError} />
      ) : null}

      <Card>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="audit-search" className="block text-xs font-medium text-slate-600">
              Search audit entries
            </label>
            <input
              id="audit-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Target ID, actor, summary..."
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>
          <div>
            <label htmlFor="audit-event-filter" className="block text-xs font-medium text-slate-600">
              Event type
            </label>
            <select
              id="audit-event-filter"
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value as 'all' | AuditEventType)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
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
            <label htmlFor="audit-actor-filter" className="block text-xs font-medium text-slate-600">
              Actor role
            </label>
            <select
              id="audit-actor-filter"
              value={actorFilter}
              onChange={(e) => setActorFilter(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="all">All roles</option>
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
          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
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
                  <tr className="border-b border-slate-200 bg-slate-50/70 font-semibold uppercase tracking-wider text-slate-500">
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
                      Target
                    </th>
                    <th scope="col" className="ui-table-th">
                      Summary
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLogs.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50/70">
                      <td className="ui-table-td whitespace-nowrap text-[length:var(--font-xs)] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <ClockIcon className="h-3 w-3 text-slate-400" />
                          {entry.timestamp}
                        </span>
                      </td>
                      <td className="ui-table-td whitespace-nowrap">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[length:var(--font-xs)] font-medium text-slate-700">
                          {EVENT_LABELS[entry.eventType]}
                        </span>
                      </td>
                      <td className="ui-table-td whitespace-nowrap text-[length:var(--font-xs)]">
                        <p className="font-medium text-slate-900">{entry.actorName}</p>
                        <p className="text-slate-500">{entry.actorRole}</p>
                      </td>
                      <td className="ui-table-td whitespace-nowrap font-mono text-[length:var(--font-xs)] font-semibold text-blue-700">
                        {entry.targetId}
                      </td>
                      <td className="ui-table-td text-[length:var(--font-xs)] leading-5 text-slate-700">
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
