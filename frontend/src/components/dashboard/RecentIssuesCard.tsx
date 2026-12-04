import type {
  IssueSeverity,
  IssueStatus,
  LabIssueRecord,
} from '../../types/superAdminDashboard'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../ui/Card'

interface RecentIssuesCardProps {
  issues: readonly LabIssueRecord[]
}

const SEVERITY_BADGES: Record<IssueSeverity, { label: string; className: string }> = {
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

const STATUS_BADGES: Record<IssueStatus, { label: string; className: string }> = {
  open: {
    label: 'Open',
    className: 'bg-rose-50 text-rose-700',
  },
  'in-progress': {
    label: 'In Progress',
    className: 'bg-blue-50 text-blue-700',
  },
  investigating: {
    label: 'Investigating',
    className: 'bg-amber-50 text-amber-700',
  },
}

export function RecentIssuesCard({ issues }: RecentIssuesCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Recent Issues</CardTitle>
          <CardDescription>
            Fictional sample incident reports for layout demonstration.
          </CardDescription>
        </div>
        <span className="inline-flex w-fit items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
          Demo Data · {issues.length} Records
        </span>
      </CardHeader>

      <CardContent className="p-0 sm:p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th scope="col" className="px-5 py-3 sm:px-6">
                  Computer ID
                </th>
                <th scope="col" className="px-4 py-3">
                  Laboratory
                </th>
                <th scope="col" className="px-4 py-3">
                  Issue Description
                </th>
                <th scope="col" className="px-4 py-3">
                  Severity
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
                <th scope="col" className="px-5 py-3 sm:px-6">
                  Reported
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {issues.map((issue) => {
                const severity = SEVERITY_BADGES[issue.severity]
                const status = STATUS_BADGES[issue.status]
                return (
                  <tr key={issue.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-semibold text-slate-900 sm:px-6">
                      {issue.computerId}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-700">
                      {issue.laboratory}
                    </td>
                    <td className="max-w-xs px-4 py-3.5 text-slate-600">
                      {issue.description}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${severity.className}`}
                      >
                        {severity.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${status.className}`}
                      >
                        {status.label}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500 sm:px-6">
                      {issue.reportedAt}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
