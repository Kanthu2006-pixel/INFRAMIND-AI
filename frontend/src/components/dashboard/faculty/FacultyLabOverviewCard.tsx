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
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <CardTitle>Laboratory Computer Overview</CardTitle>
          <CardDescription>
            Instructional readiness summary across campus laboratories (simulated status).
          </CardDescription>
        </div>
        <Link
          to="/faculty/system-status"
          className="text-xs font-medium text-blue-600 hover:text-blue-700"
        >
          Inspect all computers →
        </Link>
      </CardHeader>

      <CardContent className="p-0">
        <div className="ui-table-wrap">
          <table className="w-full min-w-[440px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 font-semibold uppercase tracking-wider text-slate-500">
                <th scope="col" className="ui-table-th">
                  Laboratory
                </th>
                <th scope="col" className="ui-table-th text-right">
                  Online
                </th>
                <th scope="col" className="ui-table-th text-right">
                  Unavailable
                </th>
                <th scope="col" className="ui-table-th text-right">
                  Open Issues
                </th>
                <th scope="col" className="ui-table-th">
                  Class Readiness
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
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
                        className:
                          'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80',
                      }
                    : unavailable >= 2
                      ? {
                          label: 'Limited Seats',
                          className:
                            'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/80',
                        }
                      : {
                          label: 'Mostly Ready',
                          className:
                            'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200/80',
                        }

                return (
                  <tr key={lab.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 sm:px-5">
                      <p className="font-medium text-slate-900">{lab.name}</p>
                      <p className="text-xs text-slate-500">{lab.location}</p>
                    </td>
                    <td className="px-3 py-3.5 text-right font-medium tabular-nums text-emerald-700">
                      {online}
                    </td>
                    <td className="px-3 py-3.5 text-right font-medium tabular-nums text-slate-700">
                      {unavailable}
                    </td>
                    <td className="px-3 py-3.5 text-right font-medium tabular-nums text-slate-900">
                      {openIssues}
                    </td>
                    <td className="px-4 py-3.5 sm:px-5">
                      <span
                        className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${readiness.className}`}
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
