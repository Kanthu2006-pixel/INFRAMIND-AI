import type { LaboratorySummary } from '../../types/superAdminDashboard'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../ui/Card'

interface LaboratoryOverviewCardProps {
  laboratories: readonly LaboratorySummary[]
}

function getLabStatus(lab: LaboratorySummary) {
  if (lab.offlineComputers >= 3 || lab.issueCount >= 2) {
    return {
      label: 'Needs Attention',
      className: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/80',
    }
  }
  if (lab.offlineComputers > 0 || lab.issueCount > 0) {
    return {
      label: 'Minor Alerts',
      className: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200',
    }
  }
  return {
    label: 'Operational',
    className: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80',
  }
}

export function LaboratoryOverviewCard({ laboratories }: LaboratoryOverviewCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Laboratory Overview</CardTitle>
          <CardDescription>
            Sample workstation availability and open issue counts by campus laboratory.
          </CardDescription>
        </div>
        <span className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
          Demo Data · {laboratories.length} Labs
        </span>
      </CardHeader>

      <CardContent className="p-0">
        <div className="ui-table-wrap">
          <table className="w-full min-w-[460px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 font-semibold uppercase tracking-wider text-slate-500">
                <th scope="col" className="ui-table-th">
                  Laboratory
                </th>
                <th scope="col" className="ui-table-th text-right">
                  Total
                </th>
                <th scope="col" className="ui-table-th text-right">
                  Online
                </th>
                <th scope="col" className="ui-table-th text-right">
                  Offline
                </th>
                <th scope="col" className="ui-table-th text-right">
                  Issues
                </th>
                <th scope="col" className="ui-table-th">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {laboratories.map((lab) => {
                const status = getLabStatus(lab)
                return (
                  <tr key={lab.id} className="hover:bg-slate-50/70">
                    <td className="ui-table-td">
                      <p className="font-medium text-slate-900">{lab.name}</p>
                      <p className="text-[length:var(--font-xs)] text-slate-500">{lab.location}</p>
                    </td>
                    <td className="ui-table-td text-right font-medium tabular-nums text-slate-700">
                      {lab.totalComputers}
                    </td>
                    <td className="ui-table-td text-right font-medium tabular-nums text-emerald-700">
                      {lab.onlineComputers}
                    </td>
                    <td className="ui-table-td text-right font-medium tabular-nums text-slate-700">
                      {lab.offlineComputers}
                    </td>
                    <td className="ui-table-td text-right font-medium tabular-nums text-slate-900">
                      {lab.issueCount}
                    </td>
                    <td className="ui-table-td">
                      <span
                        className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[length:var(--font-xs)] font-medium ${status.className}`}
                      >
                        {status.label}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
