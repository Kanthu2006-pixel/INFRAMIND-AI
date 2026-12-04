import type { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
  className?: string
}

export function Card({ children, className = '' }: CardProps) {
  return <section className={`ui-card ${className}`.trim()}>{children}</section>
}

export function CardHeader({ children, className = '' }: CardProps) {
  return (
    <div className={`ui-card-header border-b border-[#E2EAF3] ${className}`.trim()}>
      {children}
    </div>
  )
}

export function CardTitle({ children, className = '' }: CardProps) {
  return (
    <h3
      className={`text-[length:var(--font-base)] font-semibold text-[#183153] ${className}`.trim()}
    >
      {children}
    </h3>
  )
}

export function CardDescription({ children, className = '' }: CardProps) {
  return (
    <p
      className={`mt-0.5 text-[length:var(--font-xs)] text-[#64748B] ${className}`.trim()}
    >
      {children}
    </p>
  )
}

export function CardContent({ children, className = '' }: CardProps) {
  return <div className={`ui-card-body ${className}`.trim()}>{children}</div>
}
