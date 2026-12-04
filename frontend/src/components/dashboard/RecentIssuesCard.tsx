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

const STATUS_BADGES: Record<IssueStatus, { label: string; className: string }> = {
  open: {
    label: 'Open',
    className: 'bg-[#DC4545]/10 text-[#DC4545]',
  },
  'in-progress': {
    label: 'In Progress',
    className: 'bg-[#E6F7F8] text-[#0D9EAA]',
  },
  investigating: {
    label: 'Investigating',
    className: 'bg-[#F59E0B]/15 text-[#B45309]',
  },
}

export function RecentIssuesCard({ issues }: RecentIssuesCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Recent Issues</CardTitle>
          <CardDescription>
            Recent sample incidents reported across campus laboratories.
          </CardDescription>
        </div>
        <span className="inline-flex w-fit items-center rounded-md bg-[#F3F7FC] px-2.5 py-1 text-[length:var(--font-2xs)] font-medium text-[#64748B]">
          Demo Data · {issues.length} Records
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
                  Severity
                </th>
                <th scope="col" className="ui-table-th">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2EAF3]">
              {issues.map((issue) => {
                const severity = SEVERITY_BADGES[issue.severity]
                const status = STATUS_BADGES[issue.status]
                return (
                  <tr key={issue.id} className="hover:bg-[#F3F7FC]/70">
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
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[length:var(--font-2xs)] font-medium ${severity.className}`}
                      >
                        {severity.label}
                      </span>
                    </td>
                    <td className="ui-table-td">
                      <span
                        className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-[length:var(--font-2xs)] font-medium ${status.className}`}
                      >
                        {status.label}
                      </span>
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
