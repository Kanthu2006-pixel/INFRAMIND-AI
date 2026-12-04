import type { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
  className?: string
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <section
      className={`ui-card border border-slate-200 bg-white shadow-xs ${className}`.trim()}
    >
      {children}
    </section>
  )
}

export function CardHeader({ children, className = '' }: CardProps) {
  return (
    <div className={`ui-card-header border-b border-slate-100 ${className}`.trim()}>
      {children}
    </div>
  )
}

export function CardTitle({ children, className = '' }: CardProps) {
  return (
    <h3 className={`text-[length:var(--font-base)] font-semibold text-slate-900 ${className}`.trim()}>
      {children}
    </h3>
  )
}

export function CardDescription({ children, className = '' }: CardProps) {
  return (
    <p className={`mt-1 text-[length:var(--font-xs)] text-slate-500 ${className}`.trim()}>
      {children}
    </p>
  )
}

export function CardContent({ children, className = '' }: CardProps) {
  return <div className={`ui-card-body ${className}`.trim()}>{children}</div>
}
