import type { ReactNode } from 'react'
import { AlertTriangleIcon, RefreshCwIcon } from '../icons/DashboardIcons'
import { Card, CardContent } from './Card'

export function LoadingState({
  label = 'Loading INFRAMIND AI workspace data...',
}: {
  label?: string
}) {
  return (
    <Card>
      <CardContent className="flex items-center justify-center gap-3 py-12 text-sm text-[#64748B]">
        <RefreshCwIcon className="h-4 w-4 animate-spin text-[#0D9EAA]" />
        <span>{label}</span>
      </CardContent>
    </Card>
  )
}

export function ErrorBanner({
  message,
  onRetry,
  onDismiss,
}: {
  message: string
  onRetry?: () => void
  onDismiss?: () => void
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DC4545]/30 bg-[#DC4545]/8 px-4 py-3 text-sm text-[#DC4545]"
    >
      <div className="flex items-center gap-2.5">
        <AlertTriangleIcon className="h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
      <div className="flex items-center gap-2">
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="cursor-pointer rounded-md border border-[#DC4545]/30 bg-white px-2.5 py-1 text-xs font-medium text-[#DC4545] hover:bg-[#DC4545]/10"
          >
            Retry
          </button>
        ) : null}
        {onDismiss ? (
          <button
            type="button"
            onClick={onDismiss}
            className="cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-[#DC4545] hover:bg-[#DC4545]/10"
          >
            Dismiss
          </button>
        ) : null}
      </div>
    </div>
  )
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="rounded-lg border border-dashed border-[#E2EAF3] bg-[#F3F7FC] px-6 py-8 text-center">
      <p className="text-sm font-semibold text-[#183153]">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-[#64748B]">
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function SimulatedDataBanner({ context }: { context: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#E2EAF3] bg-white px-3.5 py-2 text-[length:var(--font-xs)] text-[#64748B]">
      <span className="inline-flex items-center rounded-md bg-[#E6F7F8] px-2 py-0.5 font-semibold text-[#123F68]">
        INFRAMIND AI · Prototype
      </span>
      <span>{context}</span>
    </div>
  )
}
