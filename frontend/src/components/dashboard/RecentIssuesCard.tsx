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

      <CardContent className="p-0">
        <div className="ui-table-wrap">
          <table className="w-full min-w-[540px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 font-semibold uppercase tracking-wider text-slate-500">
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
                  Severity
                </th>
                <th scope="col" className="ui-table-th">
                  Status
                </th>
                <th scope="col" className="ui-table-th">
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
                    <td className="ui-table-td whitespace-nowrap font-mono text-[length:var(--font-xs)] font-semibold text-slate-900">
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
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[length:var(--font-xs)] font-medium ${severity.className}`}
                      >
                        {severity.label}
                      </span>
                    </td>
                    <td className="ui-table-td">
                      <span
                        className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-[length:var(--font-xs)] font-medium ${status.className}`}
                      >
                        {status.label}
                      </span>
                    </td>
                    <td className="ui-table-td whitespace-nowrap text-[length:var(--font-xs)] text-slate-500">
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
