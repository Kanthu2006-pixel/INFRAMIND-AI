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
      className: 'bg-[#F59E0B]/15 text-[#B45309]',
    }
  }
  if (lab.offlineComputers > 0 || lab.issueCount > 0) {
    return {
      label: 'Minor Alerts',
      className: 'bg-[#E6F7F8] text-[#123F68]',
    }
  }
  return {
    label: 'Operational',
    className: 'bg-[#16A36A]/12 text-[#16A36A]',
  }
}

export function LaboratoryOverviewCard({ laboratories }: LaboratoryOverviewCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Laboratory Overview</CardTitle>
          <CardDescription>
            Workstation availability and issue counts across campus laboratories.
          </CardDescription>
        </div>
        <span className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-md bg-[#F3F7FC] px-2.5 py-1 text-[length:var(--font-2xs)] font-medium text-[#64748B]">
          Demo Data · {laboratories.length} Labs
        </span>
      </CardHeader>

      <CardContent className="p-0">
        <div className="ui-table-wrap">
          <table className="w-full min-w-[460px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2EAF3] bg-[#F8FBFF] font-semibold uppercase tracking-wider text-[#64748B]">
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
            <tbody className="divide-y divide-[#E2EAF3]">
              {laboratories.map((lab) => {
                const status = getLabStatus(lab)
                return (
                  <tr key={lab.id} className="hover:bg-[#F3F7FC]/70">
                    <td className="ui-table-td">
                      <p className="font-medium text-[#183153]">{lab.name}</p>
                      <p className="text-[length:var(--font-xs)] text-[#64748B]">
                        {lab.location}
                      </p>
                    </td>
                    <td className="ui-table-td text-right font-medium tabular-nums text-[#183153]">
                      {lab.totalComputers}
                    </td>
                    <td className="ui-table-td text-right font-semibold tabular-nums text-[#16A36A]">
                      {lab.onlineComputers}
                    </td>
                    <td className="ui-table-td text-right font-medium tabular-nums text-[#64748B]">
                      {lab.offlineComputers}
                    </td>
                    <td className="ui-table-td text-right font-semibold tabular-nums text-[#183153]">
                      {lab.issueCount}
                    </td>
                    <td className="ui-table-td">
                      <span
                        className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[length:var(--font-2xs)] font-medium ${status.className}`}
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
