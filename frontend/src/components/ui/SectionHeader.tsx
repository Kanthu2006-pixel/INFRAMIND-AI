import type { ReactNode } from 'react'

interface SectionHeaderProps {
  eyebrow?: string
  title: string
  description?: string
  actions?: ReactNode
}

export function SectionHeader({ eyebrow, title, description, actions }: SectionHeaderProps) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="text-[length:var(--font-2xs)] font-semibold uppercase tracking-wider text-blue-700">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="mt-1 text-[length:var(--font-xl)] font-semibold leading-tight tracking-tight text-slate-900">
          {title}
        </h2>
        {description ? (
          <p className="mt-1.5 max-w-3xl text-[length:var(--font-sm)] leading-6 text-slate-600">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div> : null}
    </div>
  )
}
