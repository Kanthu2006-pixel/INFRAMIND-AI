import type { ReactNode } from 'react'

interface PageContainerProps {
  children: ReactNode
  className?: string
}

export function PageContainer({ children, className = '' }: PageContainerProps) {
  return (
    <div className={`mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 ${className}`.trim()}>
      {children}
    </div>
  )
}
