import type {
  TechActivityCategory,
  TechActivityEvent,
} from '../../../types/labTechnicianDashboard'
import { ClockIcon } from '../../icons/DashboardIcons'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../ui/Card'

interface TechRecentActivityCardProps {
  events: readonly TechActivityEvent[]
}

const CATEGORY_DOT_STYLES: Record<TechActivityCategory, string> = {
  'issue-assigned': 'bg-blue-600',
  'investigation-started': 'bg-amber-500',
  'solution-suggested': 'bg-slate-600',
  'approval-received': 'bg-indigo-600',
  'issue-resolved': 'bg-emerald-600',
}

export function TechRecentActivityCard({ events }: TechRecentActivityCardProps) {
  return (
    <Card>
      <CardHeader className="flex items-start justify-between gap-3">
        <div>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>
            Demonstration technician workflow timeline.
          </CardDescription>
        </div>
        <span className="inline-flex shrink-0 items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
          Demo Data
        </span>
      </CardHeader>

      <CardContent>
        <ol className="space-y-4">
          {events.map((event, index) => {
            const isLast = index === events.length - 1
            return (
              <li key={event.id} className="relative flex gap-3.5">
                <div className="flex flex-col items-center">
                  <span
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ring-4 ring-white ${CATEGORY_DOT_STYLES[event.category]}`}
                  />
                  {!isLast ? (
                    <span className="mt-1 w-px flex-1 bg-slate-200" aria-hidden="true" />
                  ) : null}
                </div>

                <div className={`min-w-0 flex-1 ${!isLast ? 'pb-2' : ''}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900">{event.title}</p>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <ClockIcon className="h-3 w-3" />
                      {event.timestamp}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs leading-5 text-slate-600">
                    {event.detail}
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
