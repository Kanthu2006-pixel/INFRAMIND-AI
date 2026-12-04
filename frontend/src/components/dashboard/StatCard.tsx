import type { ReactNode } from 'react'
import { Card, CardContent } from '../ui/Card'

export type StatTone = 'neutral' | 'success' | 'warning' | 'danger'

interface StatCardProps {
  title: string
  value: number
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
    iconWrapper: 'bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-100',
    badge: 'bg-blue-50 text-blue-700',
  },
  success: {
    iconWrapper: 'bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100',
    badge: 'bg-emerald-50 text-emerald-700',
  },
  warning: {
    iconWrapper: 'bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-100',
    badge: 'bg-amber-50 text-amber-700',
  },
  danger: {
    iconWrapper: 'bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-100',
    badge: 'bg-rose-50 text-rose-700',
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
            <p className="text-[length:var(--font-xs)] font-medium text-slate-500">
              {title}
            </p>
            <p className="mt-1.5 text-[length:var(--font-stat)] font-semibold leading-none tracking-tight tabular-nums text-slate-900">
              {value}
            </p>
          </div>
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg sm:h-10 sm:w-10 ${styles.iconWrapper}`}
          >
            {icon}
          </span>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
          <span
            className={`inline-flex items-center rounded-md px-2 py-0.5 text-[length:var(--font-2xs)] font-medium ${styles.badge}`}
          >
            {statusLabel}
          </span>
          {description ? (
            <span className="text-[length:var(--font-2xs)] text-slate-500">
              {description}
            </span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
