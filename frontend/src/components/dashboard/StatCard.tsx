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
      <CardContent className="p-5 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">{title}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              {value}
            </p>
          </div>
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${styles.iconWrapper}`}
          >
            {icon}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <span
            className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${styles.badge}`}
          >
            {statusLabel}
          </span>
          {description ? (
            <span className="text-xs text-slate-500">{description}</span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
