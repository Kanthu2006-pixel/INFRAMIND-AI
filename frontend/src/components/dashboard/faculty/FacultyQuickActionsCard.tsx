import { Link } from 'react-router-dom'
import type { NavIconName } from '../../../types/navigation'
import { ArrowRightIcon } from '../../icons/DashboardIcons'
import { NavIcon } from '../../icons/NavIcons'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../ui/Card'

interface QuickAction {
  label: string
  description: string
  to: string
  icon: NavIconName
}

const FACULTY_QUICK_ACTIONS: readonly QuickAction[] = [
  {
    label: 'System Status',
    description: 'Search workstations and verify classroom readiness.',
    to: '/faculty/system-status',
    icon: 'system-status',
  },
  {
    label: 'Report an Issue',
    description: 'Submit a new workstation problem for technician triage.',
    to: '/faculty/issue-solution?action=report',
    icon: 'issue-solution',
  },
  {
    label: 'Track Issue Progress',
    description: 'View status and advisory notes for reported issues.',
    to: '/faculty/issue-solution',
    icon: 'dashboard',
  },
]

export function FacultyQuickActionsCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
        <CardDescription>
          Direct shortcuts for Faculty laboratory workflows.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div className="grid grid-cols-1 gap-2.5">
          {FACULTY_QUICK_ACTIONS.map((action) => (
            <Link
              key={`${action.to}-${action.label}`}
              to={action.to}
              className="group flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 py-3 transition-colors hover:border-blue-200 hover:bg-blue-50/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 group-hover:border-blue-200 group-hover:text-blue-600">
                  <NavIcon name={action.icon} className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900 group-hover:text-blue-700">
                    {action.label}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {action.description}
                  </p>
                </div>
              </div>
              <ArrowRightIcon className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-blue-600" />
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
