import { Link } from 'react-router-dom'
import type { ComputerRecord, IssueRecord, LaboratoryRecord } from '../../../types/labContract'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../ui/Card'

interface FacultyLabOverviewCardProps {
  labs: readonly LaboratoryRecord[]
  computers: readonly ComputerRecord[]
  issues: readonly IssueRecord[]
}

export function FacultyLabOverviewCard({
  labs,
  computers,
  issues,
}: FacultyLabOverviewCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <CardTitle>Laboratory Overview</CardTitle>
          <CardDescription>
            Instructional readiness across campus computer laboratories.
          </CardDescription>
        </div>
        <Link
          to="/faculty/system-status"
          className="text-[length:var(--font-xs)] font-semibold text-[#0D9EAA] hover:text-[#0A848F]"
        >
          Inspect all →
        </Link>
      </CardHeader>

      <CardContent className="p-0">
        <div className="ui-table-wrap">
          <table className="w-full min-w-[440px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2EAF3] bg-[#F8FBFF] font-semibold uppercase tracking-wider text-[#64748B]">
                <th scope="col" className="ui-table-th">
                  Laboratory
                </th>
                <th scope="col" className="ui-table-th text-right">
                  Available
                </th>
                <th scope="col" className="ui-table-th text-right">
                  Offline
                </th>
                <th scope="col" className="ui-table-th text-right">
                  Issues
                </th>
                <th scope="col" className="ui-table-th">
                  Readiness
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2EAF3]">
              {labs.map((lab) => {
                const labComputers = computers.filter((c) => c.labId === lab.id)
                const online = labComputers.filter((c) => c.status === 'online').length
                const unavailable = labComputers.filter((c) => c.status !== 'online').length
                const openIssues = issues.filter(
                  (i) => i.labId === lab.id && i.status !== 'resolved',
                ).length

                const readiness =
                  unavailable === 0 && openIssues === 0
                    ? {
                        label: 'Ready for Class',
                        className: 'bg-[#16A36A]/12 text-[#16A36A]',
                      }
                    : unavailable >= 2
                      ? {
                          label: 'Limited Seats',
                          className: 'bg-[#F59E0B]/15 text-[#B45309]',
                        }
                      : {
                          label: 'Mostly Ready',
                          className: 'bg-[#E6F7F8] text-[#123F68]',
                        }

                return (
                  <tr key={lab.id} className="hover:bg-[#F3F7FC]/70">
                    <td className="ui-table-td">
                      <p className="font-medium text-[#183153]">{lab.name}</p>
                      <p className="text-[length:var(--font-xs)] text-[#64748B]">
                        {lab.location}
                      </p>
                    </td>
                    <td className="ui-table-td text-right font-semibold tabular-nums text-[#16A36A]">
                      {online}
                    </td>
                    <td className="ui-table-td text-right font-medium tabular-nums text-[#64748B]">
                      {unavailable}
                    </td>
                    <td className="ui-table-td text-right font-semibold tabular-nums text-[#183153]">
                      {openIssues}
                    </td>
                    <td className="ui-table-td">
                      <span
                        className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[length:var(--font-2xs)] font-medium ${readiness.className}`}
                      >
                        {readiness.label}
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
