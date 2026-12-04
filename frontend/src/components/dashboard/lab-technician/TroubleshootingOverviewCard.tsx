import type {
  ApprovalState,
  TroubleshootingCase,
} from '../../../types/labTechnicianDashboard'
import { ListChecksIcon } from '../../icons/DashboardIcons'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../ui/Card'

interface TroubleshootingOverviewCardProps {
  cases: readonly TroubleshootingCase[]
}

const APPROVAL_STYLES: Record<ApprovalState, string> = {
  approved: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80',
  'pending-approval': 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/80',
  'demo-only': 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200',
}

export function TroubleshootingOverviewCard({
  cases,
}: TroubleshootingOverviewCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Troubleshooting Overview</CardTitle>
          <CardDescription>
            Demonstration diagnostic records and suggested remediation steps (no live repair execution).
          </CardDescription>
        </div>
        <span className="inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
          <ListChecksIcon className="h-3.5 w-3.5 text-slate-500" />
          <span>Demo Records</span>
        </span>
      </CardHeader>

      <CardContent className="space-y-4">
        {cases.map((item) => (
          <div
            key={item.id}
            className="rounded-lg border border-slate-200 bg-slate-50/40 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-blue-700">
                  {item.id}
                </span>
                <span className="font-mono text-xs font-semibold text-slate-900">
                  {item.computerId}
                </span>
                <span className="text-xs text-slate-500">{item.laboratory}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${APPROVAL_STYLES[item.approvalStatus]}`}
                >
                  {item.approvalLabel}
                </span>
                <span className="inline-flex items-center rounded-md bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-200">
                  {item.resolutionProgress}
                </span>
              </div>
            </div>

            <dl className="mt-3 grid grid-cols-1 gap-3 text-xs leading-5 md:grid-cols-3">
              <div className="rounded-md bg-white p-3 ring-1 ring-inset ring-slate-200/80">
                <dt className="font-semibold uppercase tracking-wider text-slate-400">
                  Problem Description
                </dt>
                <dd className="mt-1 text-slate-700">{item.problemDescription}</dd>
              </div>
              <div className="rounded-md bg-white p-3 ring-1 ring-inset ring-slate-200/80">
                <dt className="font-semibold uppercase tracking-wider text-slate-400">
                  Diagnostic Findings
                </dt>
                <dd className="mt-1 text-slate-700">{item.diagnosticFindings}</dd>
              </div>
              <div className="rounded-md bg-white p-3 ring-1 ring-inset ring-slate-200/80">
                <dt className="font-semibold uppercase tracking-wider text-slate-400">
                  Suggested Solution (Demo)
                </dt>
                <dd className="mt-1 text-slate-700">{item.suggestedSolution}</dd>
              </div>
            </dl>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
