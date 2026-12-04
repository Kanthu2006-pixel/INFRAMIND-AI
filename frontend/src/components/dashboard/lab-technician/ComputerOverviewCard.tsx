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
    badge: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80',
    dot: 'bg-emerald-600',
  },
  offline: {
    label: 'Offline',
    badge: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/80',
    dot: 'bg-rose-600',
  },
  maintenance: {
    label: 'Maintenance',
    badge: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/80',
    dot: 'bg-amber-500',
  },
}

export function ComputerOverviewCard({ groups }: ComputerOverviewCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Computer Overview</CardTitle>
          <CardDescription>
            Sample workstation status grouped by campus laboratory.
          </CardDescription>
        </div>
        <span className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
          Demo Data · {groups.length} Labs
        </span>
      </CardHeader>

      <CardContent className="space-y-5">
        {groups.map((group) => (
          <div
            key={group.laboratory}
            className="overflow-hidden rounded-lg border border-slate-200"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
              <div>
                <h4 className="text-xs font-semibold text-slate-900">
                  {group.laboratory}
                </h4>
                <p className="text-[11px] text-slate-500">{group.location}</p>
              </div>
              <span className="text-xs font-medium text-slate-500">
                {group.computers.length} Sample Units
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-white text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th scope="col" className="px-4 py-2">
                      Computer ID
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Laboratory
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Computer Status
                    </th>
                    <th scope="col" className="px-4 py-2">
                      Issue Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {group.computers.map((computer) => {
                    const statusStyle = COMPUTER_STATUS_STYLES[computer.computerStatus]
                    return (
                      <tr key={computer.computerId} className="hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-4 py-2.5 font-mono font-semibold text-slate-900">
                          {computer.computerId}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">
                          {computer.laboratory}
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${statusStyle.badge}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                            {statusStyle.label}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 font-medium text-slate-700">
                          {computer.issueStatus}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
