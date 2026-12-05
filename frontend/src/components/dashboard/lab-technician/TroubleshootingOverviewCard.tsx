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
  approved: 'bg-[#16A36A]/10 text-[#16A36A]',
  'pending-approval': 'bg-[#F59E0B]/15 text-[#B45309]',
  'demo-only': 'bg-slate-100 text-[#64748B]',
}

export function TroubleshootingOverviewCard({
  cases,
}: TroubleshootingOverviewCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Troubleshooting &amp; Inspection Cases</CardTitle>
          <CardDescription>
            Advisory software decisions and hardware inspection tracking (no remote repair execution).
          </CardDescription>
        </div>
        <span className="inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-[#F3F7FC] px-2.5 py-1 text-[length:var(--font-2xs)] font-medium text-[#64748B]">
          <ListChecksIcon className="h-3.5 w-3.5 text-[#0D9EAA]" />
          <span>Advisory Records</span>
        </span>
      </CardHeader>

      <CardContent className="space-y-3">
        {cases.map((item) => (
          <div
            key={item.id}
            className="rounded-lg border border-[#E2EAF3] bg-[#F8FBFF] p-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[length:var(--font-xs)] font-semibold text-[#123F68]">
                  {item.computerId}
                </span>
                <span className="text-[length:var(--font-xs)] text-[#64748B]">
                  {item.laboratory}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[length:var(--font-2xs)] font-medium ${APPROVAL_STYLES[item.approvalStatus]}`}
                >
                  {item.approvalLabel}
                </span>
                <span className="inline-flex items-center rounded-md bg-white px-2 py-0.5 text-[length:var(--font-2xs)] font-medium text-[#183153] ring-1 ring-inset ring-[#E2EAF3]">
                  {item.resolutionProgress}
                </span>
              </div>
            </div>

            <p className="mt-2 text-[length:var(--font-xs)] font-medium text-[#183153]">
              {item.problemDescription}
            </p>
            <p className="mt-1 text-[length:var(--font-xs)] text-[#64748B]">
              <span className="font-semibold text-[#183153]">Suggested:</span>{' '}
              {item.suggestedSolution}
            </p>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
