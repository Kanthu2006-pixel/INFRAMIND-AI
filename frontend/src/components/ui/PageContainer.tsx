import type { ReactNode } from 'react'

interface PageContainerProps {
  children: ReactNode
  className?: string
}

export function PageContainer({ children, className = '' }: PageContainerProps) {
  return (
    <div className={`ui-container ui-page-stack ${className}`.trim()}>
      {children}
    </div>
  )
}
