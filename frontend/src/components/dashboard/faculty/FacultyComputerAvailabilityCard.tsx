import { Link } from 'react-router-dom'
import type { ComputerRecord, ComputerStatus } from '../../../types/labContract'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../ui/Card'

interface FacultyComputerAvailabilityCardProps {
  computers: readonly ComputerRecord[]
}

const STATUS_META: Record<
  ComputerStatus,
  { label: string; badge: string; dot: string }
> = {
  online: {
    label: 'Available',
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

export function FacultyComputerAvailabilityCard({
  computers,
}: FacultyComputerAvailabilityCardProps) {
  const previewComputers = computers.slice(0, 6)

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <CardTitle>Computer Availability</CardTitle>
          <CardDescription>
            Simulated seat readiness across campus workstations.
          </CardDescription>
        </div>
        <span className="rounded-md bg-[#F3F7FC] px-2.5 py-1 text-[length:var(--font-2xs)] font-medium text-[#64748B]">
          Sample Units
        </span>
      </CardHeader>

      <CardContent className="space-y-2.5">
        <ul className="divide-y divide-[#E2EAF3]">
          {previewComputers.map((computer) => {
            const meta = STATUS_META[computer.status]
            return (
              <li
                key={computer.id}
                className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="font-mono text-[length:var(--font-xs)] font-semibold text-[#183153]">
                    {computer.id}
                  </p>
                  <p className="truncate text-[length:var(--font-2xs)] text-[#64748B]">
                    {computer.labName} · {computer.seatLabel}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[length:var(--font-2xs)] font-medium ${meta.badge}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                    {meta.label}
                  </span>
                  <Link
                    to={`/faculty/issue-solution?computerId=${encodeURIComponent(computer.id)}`}
                    className="text-[length:var(--font-2xs)] font-semibold text-[#0D9EAA] hover:text-[#0A848F]"
                  >
                    Report
                  </Link>
                </div>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}
