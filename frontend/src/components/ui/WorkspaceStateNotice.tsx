import { AlertTriangleIcon, RefreshCwIcon } from '../icons/DashboardIcons'
import { Card, CardContent } from './Card'

export function LoadingState({ label = 'Loading laboratory workspace data...' }: { label?: string }) {
  return (
    <Card>
      <CardContent className="flex items-center justify-center gap-3 py-12 text-sm text-slate-600">
        <RefreshCwIcon className="h-4 w-4 animate-spin text-blue-600" />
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
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
    >
      <div className="flex items-center gap-2.5">
        <AlertTriangleIcon className="h-4 w-4 shrink-0 text-rose-600" />
        <span>{message}</span>
      </div>
      <div className="flex items-center gap-2">
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="cursor-pointer rounded-md border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
          >
            Retry
          </button>
        ) : null}
        {onDismiss ? (
          <button
            type="button"
            onClick={onDismiss}
            className="cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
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
  action?: React.ReactNode
}) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center">
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

export function SimulatedDataBanner({ context }: { context: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
      <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 font-medium text-blue-700">
        Simulated Prototype Data
      </span>
      <span>{context}</span>
    </div>
  )
}
