import type { SystemHealthComponent } from '../../types/superAdminDashboard'
import { ServerIcon } from '../icons/DashboardIcons'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../ui/Card'

interface SystemHealthCardProps {
  components: readonly SystemHealthComponent[]
}

export function SystemHealthCard({ components }: SystemHealthCardProps) {
  return (
    <Card>
      <CardHeader className="flex items-start justify-between gap-3">
        <div>
          <CardTitle>System Health</CardTitle>
          <CardDescription>
            Component connectivity overview (prototype interface only).
          </CardDescription>
        </div>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
          <ServerIcon className="h-4 w-4" />
        </span>
      </CardHeader>

      <CardContent>
        <ul className="divide-y divide-slate-100">
          {components.map((component) => {
            const isDemoActive = component.state === 'demo-active'
            return (
              <li key={component.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-900">
                    {component.name}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      isDemoActive
                        ? 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200/80'
                        : 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isDemoActive ? 'bg-blue-600' : 'bg-slate-400'
                      }`}
                    />
                    {component.statusLabel}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {component.detail}
                </p>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}
