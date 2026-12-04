import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { BrandLogo } from '../../components/branding/BrandLogo'

interface AuthLayoutProps {
  title: string
  subtitle: string
  roleBadge?: string
  children: ReactNode
  maxWidthClass?: string
}

export function AuthLayout({
  title,
  subtitle,
  roleBadge,
  children,
  maxWidthClass = 'max-w-md',
}: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#F3F7FC] px-4 py-8 text-[#183153] sm:px-6">
      <div className={`mx-auto w-full ${maxWidthClass} my-auto space-y-5`}>
        <div className="flex flex-col items-center text-center">
          <Link
            to="/"
            className="inline-flex items-center rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9EAA]"
          >
            <BrandLogo theme="light" />
          </Link>

          {roleBadge ? (
            <span className="mt-4 inline-flex items-center rounded-full bg-[#E6F7F8] px-3 py-0.5 text-[length:var(--font-2xs)] font-semibold uppercase tracking-wider text-[#123F68]">
              {roleBadge}
            </span>
          ) : null}

          <h1 className="mt-2.5 text-[length:var(--font-xl)] font-bold tracking-tight text-[#183153]">
            {title}
          </h1>
          <p className="mt-1 max-w-md text-[length:var(--font-sm)] text-[#64748B]">
            {subtitle}
          </p>
        </div>

        <div className="rounded-xl border border-[#E2EAF3] bg-white p-5 shadow-xs sm:p-6">
          {children}
        </div>

        <p className="text-center text-[length:var(--font-2xs)] leading-4 text-[#64748B]">
          Frontend prototype authentication using local browser storage — not for production security.
        </p>
      </div>
    </div>
  )
}
