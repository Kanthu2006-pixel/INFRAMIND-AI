import { Link } from 'react-router-dom'
import type { IssueRecord, IssueStatus } from '../../../types/labContract'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../ui/Card'
import { EmptyState } from '../../ui/WorkspaceStateNotice'

interface FacultyReportedIssuesCardProps {
  issues: readonly IssueRecord[]
}

const STATUS_BADGE: Record<IssueStatus, { label: string; className: string }> = {
  open: { label: 'Reported', className: 'bg-rose-50 text-rose-700' },
  assigned: { label: 'Assigned', className: 'bg-slate-100 text-slate-700' },
  in_progress: { label: 'In Progress', className: 'bg-blue-50 text-blue-700' },
  awaiting_approval: {
    label: 'Awaiting Approval',
    className: 'bg-amber-50 text-amber-700',
  },
  resolved: { label: 'Resolved', className: 'bg-emerald-50 text-emerald-700' },
}

export function FacultyReportedIssuesCard({ issues }: FacultyReportedIssuesCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <CardTitle>Reported Issues &amp; Progress</CardTitle>
          <CardDescription>
            Status of issues reported by Faculty across campus laboratories.
          </CardDescription>
        </div>
        <Link
          to="/faculty/issue-solution"
          className="text-xs font-medium text-blue-600 hover:text-blue-700"
        >
          View all &amp; track progress →
        </Link>
      </CardHeader>

      <CardContent>
        {issues.length === 0 ? (
          <EmptyState
            title="No issues reported yet"
            description="Submit an issue report if a laboratory computer is unavailable before your class."
            action={
              <Link
                to="/faculty/issue-solution?action=report"
                className="inline-flex rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Report an Issue
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {issues.map((issue) => {
              const badge = STATUS_BADGE[issue.status]
              return (
                <li key={issue.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-blue-700">
                        {issue.id}
                      </span>
                      <span className="font-mono font-semibold text-slate-800">
                        {issue.computerId}
                      </span>
                    </div>
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-medium ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-slate-900">
                    {issue.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {issue.labName} · Updated {issue.updatedAt}
                  </p>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
