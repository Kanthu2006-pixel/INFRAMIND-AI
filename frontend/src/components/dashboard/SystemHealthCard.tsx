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
  const activeCount = components.filter((c) => c.state === 'demo-active').length

  return (
    <Card className="h-full">
      <CardHeader className="flex items-start justify-between gap-3">
        <div>
          <CardTitle>System Health</CardTitle>
          <CardDescription>
            Application, database, and monitoring connectivity status.
          </CardDescription>
        </div>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E6F7F8] text-[#0D9EAA]">
          <ServerIcon className="h-4 w-4" />
        </span>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Overall health indicator */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2EAF3] bg-[#F3F7FC] px-3 py-2.5">
          <span className="text-[length:var(--font-xs)] font-semibold text-[#183153]">
            Overall Health Indicator
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B]/15 px-2.5 py-0.5 text-[length:var(--font-2xs)] font-semibold text-[#B45309]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
            Demo Mode ({activeCount}/{components.length} UI Ready)
          </span>
        </div>

        <ul className="divide-y divide-[#E2EAF3]">
          {components.map((component) => {
            const isDemoActive = component.state === 'demo-active'
            return (
              <li key={component.id} className="py-2.5 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[length:var(--font-sm)] font-medium text-[#183153]">
                    {component.name}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[length:var(--font-2xs)] font-medium ${
                      isDemoActive
                        ? 'bg-[#16A36A]/10 text-[#16A36A]'
                        : 'bg-slate-100 text-[#64748B]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isDemoActive ? 'bg-[#16A36A]' : 'bg-[#64748B]'
                      }`}
                    />
                    {component.statusLabel}
                  </span>
                </div>
                <p className="mt-1 text-[length:var(--font-xs)] leading-5 text-[#64748B]">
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
