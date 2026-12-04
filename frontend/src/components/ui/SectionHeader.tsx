import type { ReactNode } from 'react'

interface SectionHeaderProps {
  eyebrow?: string
  title: string
  description?: string
  actions?: ReactNode
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
}: SectionHeaderProps) {
  return (
    <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="text-[length:var(--font-2xs)] font-semibold uppercase tracking-wider text-[#0D9EAA]">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="mt-0.5 text-[length:var(--font-xl)] font-semibold leading-tight tracking-tight text-[#183153]">
          {title}
        </h2>
        {description ? (
          <p className="mt-1 max-w-3xl text-[length:var(--font-sm)] leading-5 text-[#64748B]">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  )
}
