import type {
  ComputerRuntimeStatus,
  GroupedLabComputers,
} from '../../../types/labTechnicianDashboard'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../ui/Card'

interface ComputerOverviewCardProps {
  groups: readonly GroupedLabComputers[]
}

const COMPUTER_STATUS_STYLES: Record<
  ComputerRuntimeStatus,
  { label: string; badge: string; dot: string }
> = {
  online: {
    label: 'Online',
    badge: 'bg-[#16A36A]/10 text-[#16A36A]',
    dot: 'bg-[#16A36A]',
  },
  offline: {
    label: 'Offline',
    badge: 'bg-[#DC4545]/10 text-[#DC4545]',
    dot: 'bg-[#DC4545]',
  },
  maintenance: {
    label: 'Maintenance',
    badge: 'bg-[#F59E0B]/15 text-[#B45309]',
    dot: 'bg-[#F59E0B]',
  },
}

export function ComputerOverviewCard({ groups }: ComputerOverviewCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Computer Status</CardTitle>
          <CardDescription>
            Sample workstation state grouped by campus laboratory.
          </CardDescription>
        </div>
        <span className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-md bg-[#F3F7FC] px-2.5 py-1 text-[length:var(--font-2xs)] font-medium text-[#64748B]">
          Demo Data · {groups.length} Labs
        </span>
      </CardHeader>

      <CardContent className="space-y-3.5">
        {groups.map((group) => (
          <div
            key={group.laboratory}
            className="overflow-hidden rounded-lg border border-[#E2EAF3]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2EAF3] bg-[#F8FBFF] px-3.5 py-2">
              <div>
                <h4 className="text-[length:var(--font-xs)] font-semibold text-[#183153]">
                  {group.laboratory}
                </h4>
                <p className="text-[length:var(--font-2xs)] text-[#64748B]">
                  {group.location}
                </p>
              </div>
              <span className="text-[length:var(--font-2xs)] font-medium text-[#64748B]">
                {group.computers.length} Units
              </span>
            </div>

            <div className="divide-y divide-[#E2EAF3] bg-white">
              {group.computers.map((computer) => {
                const statusStyle = COMPUTER_STATUS_STYLES[computer.computerStatus]
                return (
                  <div
                    key={computer.computerId}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 text-[length:var(--font-xs)]"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-semibold text-[#183153]">
                        {computer.computerId}
                      </span>
                      <span className="text-[#64748B]">{computer.issueStatus}</span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[length:var(--font-2xs)] font-medium ${statusStyle.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                      {statusStyle.label}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
