import { Link } from 'react-router-dom'
import { ArrowRightIcon, ShieldCheckIcon } from '../../components/icons/DashboardIcons'
import { ROLE_CONFIGS } from '../../config/navigation'
import { AuthLayout } from './AuthLayout'

export function WelcomePage() {
  return (
    <AuthLayout
      title="Select Your Workspace Role"
      subtitle="Choose your authorized campus role to sign in to the INFRAMIND AI laboratory monitoring portal."
      maxWidthClass="max-w-3xl"
    >
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
        {ROLE_CONFIGS.map((role) => (
          <Link
            key={role.id}
            to={`/login/${role.id}`}
            className="group flex flex-col justify-between rounded-xl border border-[#E2EAF3] bg-[#F8FBFF] p-4 transition-colors hover:border-[#0D9EAA] hover:bg-[#E6F7F8]/45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9EAA]"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#123F68] text-white">
                  <ShieldCheckIcon className="h-4 w-4" />
                </span>
                <ArrowRightIcon className="h-4 w-4 text-[#64748B] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0D9EAA]" />
              </div>
              <h2 className="mt-3 text-[length:var(--font-base)] font-semibold text-[#183153]">
                {role.label}
              </h2>
              <p className="mt-1 text-[length:var(--font-xs)] leading-5 text-[#64748B]">
                {role.description}
              </p>
            </div>

            <span className="mt-4 inline-flex items-center text-[length:var(--font-xs)] font-semibold text-[#0D9EAA]">
              Continue to {role.shortLabel} Login →
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-5 rounded-lg border border-[#E2EAF3] bg-[#F3F7FC] px-4 py-3 text-[length:var(--font-xs)] text-[#64748B]">
        <span className="font-semibold text-[#183153]">Prototype Scope:</span>{' '}
        Super Admin and Lab Technician portals support demonstration login and registration. Faculty access uses a shared demonstration login without self-registration.
      </div>
    </AuthLayout>
  )
}
