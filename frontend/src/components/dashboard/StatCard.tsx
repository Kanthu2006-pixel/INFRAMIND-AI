import type { ReactNode } from 'react'
import { Card, CardContent } from '../ui/Card'

export type StatTone = 'neutral' | 'success' | 'warning' | 'danger'

interface StatCardProps {
  title: string
  value: number | string
  icon: ReactNode
  statusLabel: string
  tone?: StatTone
  description?: string
}

const TONE_STYLES: Record<
  StatTone,
  {
    iconWrapper: string
    badge: string
  }
> = {
  neutral: {
    iconWrapper: 'bg-[#E6F7F8] text-[#0D9EAA] ring-1 ring-inset ring-[#0D9EAA]/20',
    badge: 'bg-[#E6F7F8] text-[#123F68]',
  },
  success: {
    iconWrapper: 'bg-[#16A36A]/10 text-[#16A36A] ring-1 ring-inset ring-[#16A36A]/20',
    badge: 'bg-[#16A36A]/10 text-[#16A36A]',
  },
  warning: {
    iconWrapper: 'bg-[#F59E0B]/12 text-[#B45309] ring-1 ring-inset ring-[#F59E0B]/25',
    badge: 'bg-[#F59E0B]/12 text-[#B45309]',
  },
  danger: {
    iconWrapper: 'bg-[#DC4545]/10 text-[#DC4545] ring-1 ring-inset ring-[#DC4545]/20',
    badge: 'bg-[#DC4545]/10 text-[#DC4545]',
  },
}

export function StatCard({
  title,
  value,
  icon,
  statusLabel,
  tone = 'neutral',
  description,
}: StatCardProps) {
  const styles = TONE_STYLES[tone]

  return (
    <Card>
      <CardContent>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[length:var(--font-xs)] font-medium text-[#64748B]">
              {title}
            </p>
            <p className="mt-1.5 text-[length:var(--font-stat)] font-bold leading-none tracking-tight tabular-nums text-[#183153]">
              {value}
            </p>
          </div>
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${styles.iconWrapper}`}
          >
            {icon}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2EAF3] pt-2.5">
          <span
            className={`inline-flex items-center rounded-md px-2 py-0.5 text-[length:var(--font-2xs)] font-medium ${styles.badge}`}
          >
            {statusLabel}
          </span>
          {description ? (
            <span className="text-[length:var(--font-2xs)] text-[#64748B]">
              {description}
            </span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
