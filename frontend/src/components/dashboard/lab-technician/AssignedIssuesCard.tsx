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
    className: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/80',
  },
  medium: {
    label: 'Medium',
    className: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/80',
  },
  low: {
    label: 'Low',
    className: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200',
  },
}

const STATUS_BADGES: Record<TechIssueStatus, { label: string; className: string }> = {
  pending: {
    label: 'Pending',
    className: 'bg-amber-50 text-amber-700',
  },
  'in-progress': {
    label: 'In Progress',
    className: 'bg-blue-50 text-blue-700',
  },
  resolved: {
    label: 'Resolved',
    className: 'bg-emerald-50 text-emerald-700',
  },
}

export function AssignedIssuesCard({ issues }: AssignedIssuesCardProps) {
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null)
  const selectedIssue = issues.find((issue) => issue.id === selectedIssueId) ?? null

  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Assigned Issues</CardTitle>
          <CardDescription>
            Sample laboratory workstation issues assigned for technician review.
          </CardDescription>
        </div>
        <span className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
          Demo Data · {issues.length} Issues
        </span>
      </CardHeader>

      <CardContent className="p-0">
        <div className="ui-table-wrap">
          <table className="w-full min-w-[560px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 font-semibold uppercase tracking-wider text-slate-500">
                <th scope="col" className="ui-table-th">
                  Issue ID
                </th>
                <th scope="col" className="ui-table-th">
                  Computer ID
                </th>
                <th scope="col" className="ui-table-th">
                  Laboratory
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
                <th scope="col" className="ui-table-th hidden xl:table-cell">
                  Reported
                </th>
                <th scope="col" className="ui-table-th text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {issues.map((issue) => {
                const priority = PRIORITY_BADGES[issue.priority]
                const status = STATUS_BADGES[issue.status]
                const isSelected = selectedIssue?.id === issue.id

                return (
                  <tr
                    key={issue.id}
                    className={isSelected ? 'bg-blue-50/40' : 'hover:bg-slate-50/70'}
                  >
                    <td className="ui-table-td whitespace-nowrap font-mono text-[length:var(--font-xs)] font-semibold text-slate-800">
                      {issue.id}
                    </td>
                    <td className="ui-table-td whitespace-nowrap font-mono text-[length:var(--font-xs)] font-medium text-slate-900">
                      {issue.computerId}
                    </td>
                    <td className="ui-table-td text-[length:var(--font-xs)] font-medium text-slate-700">
                      {issue.laboratory}
                    </td>
                    <td className="ui-table-td max-w-xs text-slate-600">
                      {issue.description}
                    </td>
                    <td className="ui-table-td">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[length:var(--font-xs)] font-medium ${priority.className}`}
                      >
                        {priority.label}
                      </span>
                    </td>
                    <td className="ui-table-td">
                      <span
                        className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-[length:var(--font-xs)] font-medium ${status.className}`}
                      >
                        {status.label}
                      </span>
                      <span className="mt-1 block text-[length:var(--font-2xs)] text-slate-400 xl:hidden">
                        {issue.reportedAt}
                      </span>
                    </td>
                    <td className="ui-table-td hidden whitespace-nowrap text-[length:var(--font-xs)] text-slate-500 xl:table-cell">
                      {issue.reportedAt}
                    </td>
                    <td className="ui-table-td whitespace-nowrap text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedIssueId(isSelected ? null : issue.id)
                        }
                        aria-expanded={isSelected}
                        className={`ui-control-sm inline-flex cursor-pointer items-center gap-1.5 border px-2.5 font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                          isSelected
                            ? 'border-blue-300 bg-blue-50 text-blue-700'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <EyeIcon className="h-3.5 w-3.5" />
                        <span>{isSelected ? 'Hide details' : 'View details'}</span>
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {selectedIssue ? (
          <div className="border-t border-slate-200 bg-slate-50/80 px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-blue-700">
                    {selectedIssue.id}
                  </span>
                  <span className="text-xs text-slate-400">·</span>
                  <span className="font-mono text-xs font-medium text-slate-800">
                    {selectedIssue.computerId}
                  </span>
                  <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                    Demo Preview
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-900">
                  {selectedIssue.description}
                </p>
                <p className="text-xs leading-5 text-slate-600">
                  {selectedIssue.diagnosticNote}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedIssueId(null)}
                className="cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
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
