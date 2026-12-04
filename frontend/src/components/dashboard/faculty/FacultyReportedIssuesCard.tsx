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
  open: { label: 'Reported', className: 'bg-[#DC4545]/10 text-[#DC4545]' },
  assigned: { label: 'Assigned', className: 'bg-slate-100 text-[#64748B]' },
  in_progress: { label: 'In Progress', className: 'bg-[#E6F7F8] text-[#0D9EAA]' },
  awaiting_approval: {
    label: 'Awaiting Approval',
    className: 'bg-[#F59E0B]/15 text-[#B45309]',
  },
  resolved: { label: 'Resolved', className: 'bg-[#16A36A]/12 text-[#16A36A]' },
}

export function FacultyReportedIssuesCard({ issues }: FacultyReportedIssuesCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <CardTitle>My Reported Issues</CardTitle>
          <CardDescription>
            Workstation issues reported by Faculty for technician follow-up.
          </CardDescription>
        </div>
        <Link
          to="/faculty/issue-solution"
          className="text-[length:var(--font-xs)] font-semibold text-[#0D9EAA] hover:text-[#0A848F]"
        >
          View all →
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
                className="inline-flex rounded-lg bg-[#0D9EAA] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0A848F]"
              >
                Report an Issue
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-[#E2EAF3]">
            {issues.map((issue) => {
              const badge = STATUS_BADGE[issue.status]
              return (
                <li key={issue.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[length:var(--font-xs)]">
                      <span className="font-mono font-semibold text-[#123F68]">
                        {issue.computerId}
                      </span>
                      <span className="text-[#64748B]">·</span>
                      <span className="capitalize text-[#64748B]">
                        {issue.priority} priority
                      </span>
                    </div>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[length:var(--font-2xs)] font-medium ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-1 text-[length:var(--font-sm)] font-medium text-[#183153]">
                    {issue.title}
                  </p>
                  <p className="mt-0.5 text-[length:var(--font-xs)] text-[#64748B]">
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
