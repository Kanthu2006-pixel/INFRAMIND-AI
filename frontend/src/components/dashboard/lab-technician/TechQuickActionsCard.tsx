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

interface QuickActionItem {
  label: string
  description: string
  to: string
  icon: NavIconName
}

const LAB_TECH_QUICK_ACTIONS: readonly QuickActionItem[] = [
  {
    label: 'System Status',
    description: 'Inspect workstation availability across campus labs.',
    to: '/lab-technician/system-status',
    icon: 'system-status',
  },
  {
    label: 'Issue & Solution',
    description: 'Review diagnostics and troubleshooting workflows.',
    to: '/lab-technician/issue-solution',
    icon: 'issue-solution',
  },
  {
    label: 'Audit Logs',
    description: 'Check history of troubleshooting and status updates.',
    to: '/lab-technician/audit-logs',
    icon: 'audit-logs',
  },
  {
    label: 'Settings',
    description: 'Adjust Lab Technician workspace preferences.',
    to: '/lab-technician/settings',
    icon: 'settings',
  },
]

export function TechQuickActionsCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
        <CardDescription>
          Shortcuts to Lab Technician workspace modules.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-1">
          {LAB_TECH_QUICK_ACTIONS.map((action) => (
            <Link
              key={action.to}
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
