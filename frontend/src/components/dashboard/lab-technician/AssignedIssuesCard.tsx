import { useState } from 'react'
import type {
  AssignedIssueRecord,
  TechIssuePriority,
  TechIssueStatus,
} from '../../../types/labTechnicianDashboard'
import { EyeIcon } from '../../icons/DashboardIcons'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../ui/Card'

interface AssignedIssuesCardProps {
  issues: readonly AssignedIssueRecord[]
}

const PRIORITY_BADGES: Record<TechIssuePriority, { label: string; className: string }> = {
  high: {
    label: 'High',
    className: 'bg-[#DC4545]/10 text-[#DC4545]',
  },
  medium: {
    label: 'Medium',
    className: 'bg-[#F59E0B]/15 text-[#B45309]',
  },
  low: {
    label: 'Low',
    className: 'bg-slate-100 text-[#64748B]',
  },
}

const STATUS_BADGES: Record<TechIssueStatus, { label: string; className: string }> = {
  pending: {
    label: 'Pending',
    className: 'bg-[#F59E0B]/15 text-[#B45309]',
  },
  'in-progress': {
    label: 'In Progress',
    className: 'bg-[#E6F7F8] text-[#0D9EAA]',
  },
  resolved: {
    label: 'Resolved',
    className: 'bg-[#16A36A]/12 text-[#16A36A]',
  },
}

export function AssignedIssuesCard({ issues }: AssignedIssuesCardProps) {
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null)
  const selectedIssue = issues.find((issue) => issue.id === selectedIssueId) ?? null

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Assigned Issues</CardTitle>
          <CardDescription>
            Workstation incidents assigned for Lab Technician inspection.
          </CardDescription>
        </div>
        <span className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-md bg-[#F3F7FC] px-2.5 py-1 text-[length:var(--font-2xs)] font-medium text-[#64748B]">
          Demo Data · {issues.length} Issues
        </span>
      </CardHeader>

      <CardContent className="p-0">
        <div className="ui-table-wrap">
          <table className="w-full min-w-[480px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2EAF3] bg-[#F8FBFF] font-semibold uppercase tracking-wider text-[#64748B]">
                <th scope="col" className="ui-table-th">
                  Computer
                </th>
                <th scope="col" className="ui-table-th">
                  Issue Description
                </th>
                <th scope="col" className="ui-table-th">
                  Priority
                </th>
                <th scope="col" className="ui-table-th">
                  Status
                </th>
                <th scope="col" className="ui-table-th text-right">
                  Details
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2EAF3]">
              {issues.map((issue) => {
                const priority = PRIORITY_BADGES[issue.priority]
                const status = STATUS_BADGES[issue.status]
                const isSelected = selectedIssue?.id === issue.id

                return (
                  <tr
                    key={issue.id}
                    className={isSelected ? 'bg-[#E6F7F8]/50' : 'hover:bg-[#F3F7FC]/70'}
                  >
                    <td className="ui-table-td">
                      <p className="whitespace-nowrap font-mono text-[length:var(--font-xs)] font-semibold text-[#183153]">
                        {issue.computerId}
                      </p>
                      <p className="text-[length:var(--font-2xs)] text-[#64748B]">
                        {issue.laboratory}
                      </p>
                    </td>
                    <td className="ui-table-td text-[#183153]">
                      <p>{issue.description}</p>
                      <p className="mt-0.5 text-[length:var(--font-2xs)] text-[#64748B]">
                        {issue.reportedAt}
                      </p>
                    </td>
                    <td className="ui-table-td">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[length:var(--font-2xs)] font-medium ${priority.className}`}
                      >
                        {priority.label}
                      </span>
                    </td>
                    <td className="ui-table-td">
                      <span
                        className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-[length:var(--font-2xs)] font-medium ${status.className}`}
                      >
                        {status.label}
                      </span>
                    </td>
                    <td className="ui-table-td whitespace-nowrap text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedIssueId(isSelected ? null : issue.id)
                        }
                        aria-expanded={isSelected}
                        className={`ui-control-sm inline-flex cursor-pointer items-center gap-1.5 border px-2.5 font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9EAA] ${
                          isSelected
                            ? 'border-[#0D9EAA] bg-[#E6F7F8] text-[#123F68]'
                            : 'border-[#E2EAF3] bg-white text-[#183153] hover:bg-[#F3F7FC]'
                        }`}
                      >
                        <EyeIcon className="h-3.5 w-3.5" />
                        <span>{isSelected ? 'Hide' : 'View'}</span>
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {selectedIssue ? (
          <div className="border-t border-[#E2EAF3] bg-[#F3F7FC] px-4 py-3.5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#123F68]">
                    {selectedIssue.computerId}
                  </span>
                  <span className="text-xs text-[#64748B]">·</span>
                  <span className="text-xs text-[#64748B]">
                    {selectedIssue.laboratory}
                  </span>
                  <span className="rounded bg-white px-1.5 py-0.5 text-[11px] font-medium text-[#64748B] ring-1 ring-inset ring-[#E2EAF3]">
                    Demo Preview
                  </span>
                </div>
                <p className="text-sm font-medium text-[#183153]">
                  {selectedIssue.description}
                </p>
                <p className="text-xs leading-5 text-[#64748B]">
                  {selectedIssue.diagnosticNote}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedIssueId(null)}
                className="cursor-pointer rounded-md border border-[#E2EAF3] bg-white px-2.5 py-1 text-xs font-medium text-[#183153] hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
