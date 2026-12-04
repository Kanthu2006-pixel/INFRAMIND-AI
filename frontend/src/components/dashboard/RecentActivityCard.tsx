import type { ActivityCategory, ActivityEvent } from '../../types/superAdminDashboard'
import { ClockIcon } from '../icons/DashboardIcons'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../ui/Card'

interface RecentActivityCardProps {
  events: readonly ActivityEvent[]
}

const CATEGORY_DOT_STYLES: Record<ActivityCategory, string> = {
  'computer-registered': 'bg-[#0D9EAA]',
  'user-created': 'bg-[#16A36A]',
  'issue-reported': 'bg-[#F59E0B]',
  'issue-updated': 'bg-[#123F68]',
}

export function RecentActivityCard({ events }: RecentActivityCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex items-start justify-between gap-3">
        <div>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>
            Demonstration feed for registrations and issue updates.
          </CardDescription>
        </div>
        <span className="inline-flex shrink-0 items-center rounded-md bg-[#F3F7FC] px-2.5 py-1 text-[length:var(--font-2xs)] font-medium text-[#64748B]">
          Demo Data
        </span>
      </CardHeader>

      <CardContent>
        <ol className="space-y-3.5">
          {events.map((event, index) => {
            const isLast = index === events.length - 1
            return (
              <li key={event.id} className="relative flex gap-3">
                <div className="flex flex-col items-center">
                  <span
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ring-4 ring-white ${CATEGORY_DOT_STYLES[event.category]}`}
                  />
                  {!isLast ? (
                    <span className="mt-1 w-px flex-1 bg-[#E2EAF3]" aria-hidden="true" />
                  ) : null}
                </div>

                <div className={`min-w-0 flex-1 ${!isLast ? 'pb-1.5' : ''}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[length:var(--font-sm)] font-medium text-[#183153]">
                      {event.title}
                    </p>
                    <span className="inline-flex items-center gap-1 text-[length:var(--font-2xs)] text-[#64748B]">
                      <ClockIcon className="h-3 w-3" />
                      {event.timestamp}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[length:var(--font-xs)] leading-5 text-[#64748B]">
                    {event.detail}
                  </p>
                  <p className="mt-0.5 text-[length:var(--font-2xs)] font-medium text-[#64748B]">
                    Role: {event.actorRole}
                  </p>
                </div>
              </li>
            )
          })}
        </ol>
      </CardContent>
    </Card>
  )
}
