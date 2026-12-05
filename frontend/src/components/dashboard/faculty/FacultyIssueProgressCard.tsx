import type { IssueRecord, IssueStatus } from '../../../types/labContract'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../ui/Card'

interface FacultyIssueProgressCardProps {
  issues: readonly IssueRecord[]
}

const PROGRESS_STAGES: readonly {
  status: IssueStatus
  label: string
  barClass: string
  badgeClass: string
}[] = [
  {
    status: 'open',
    label: 'Reported',
    barClass: 'bg-[#DC4545]',
    badgeClass: 'bg-[#DC4545]/10 text-[#DC4545]',
  },
  {
    status: 'assigned',
    label: 'Assigned to Technician',
    barClass: 'bg-[#123F68]',
    badgeClass: 'bg-slate-100 text-[#183153]',
  },
  {
    status: 'in_progress',
    label: 'In Progress',
    barClass: 'bg-[#0D9EAA]',
    badgeClass: 'bg-[#E6F7F8] text-[#0D9EAA]',
  },
  {
    status: 'resolved',
    label: 'Resolved',
    barClass: 'bg-[#16A36A]',
    badgeClass: 'bg-[#16A36A]/12 text-[#16A36A]',
  },
]

export function FacultyIssueProgressCard({ issues }: FacultyIssueProgressCardProps) {
  const total = issues.length
  const aiCount = issues.filter((i) => i.source === 'AI_DETECTED').length
  const userCount = issues.filter((i) => i.source === 'USER_REPORTED').length

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Issue Progress</CardTitle>
        <CardDescription>
          Lifecycle breakdown ({aiCount} AI Detected · {userCount} User Reported).
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3.5">
        {PROGRESS_STAGES.map((stage) => {
          const count = issues.filter((i) => i.status === stage.status).length
          const percent = total > 0 ? Math.round((count / total) * 100) : 0

          return (
            <div key={stage.status} className="space-y-1.5">
              <div className="flex items-center justify-between text-[length:var(--font-xs)]">
                <span className="font-medium text-[#183153]">{stage.label}</span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[length:var(--font-2xs)] font-semibold ${stage.badgeClass}`}
                >
                  {count} {count === 1 ? 'issue' : 'issues'}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2EAF3]">
                <div
                  className={`h-full rounded-full ${stage.barClass}`}
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
