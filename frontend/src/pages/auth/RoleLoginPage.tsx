import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { EyeIcon, EyeOffIcon } from '../../components/icons/DashboardIcons'
import { ROLE_CONFIGS } from '../../config/navigation'
import { useAuth } from '../../context/useAuth'
import type { RoleId } from '../../types/navigation'
import { AuthLayout } from './AuthLayout'

interface RoleLoginPageProps {
  roleId: RoleId
}

export function RoleLoginPage({ roleId }: RoleLoginPageProps) {
  const navigate = useNavigate()
  const { loginWithRole } = useAuth()
  const roleConfig = ROLE_CONFIGS.find((r) => r.id === roleId)

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!roleConfig) {
    return <Navigate to="/" replace />
  }

  const isFaculty = roleId === 'faculty'

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    const result = await loginWithRole(roleId, identifier, password)
    if (!result.ok) {
      setError(result.error ?? 'Unable to sign in.')
      return
    }
    navigate(roleConfig.basePath)
  }

  return (
    <AuthLayout
      roleBadge={roleConfig.label}
      title={`${roleConfig.label} Sign In`}
      subtitle={
        isFaculty
          ? 'Sign in using the shared Faculty demonstration account.'
          : `Access the ${roleConfig.label} workspace in INFRAMIND AI.`
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-[#DC4545]/30 bg-[#DC4545]/10 px-3 py-2 text-[length:var(--font-xs)] font-medium text-[#DC4545]"
          >
            {error}
          </div>
        ) : null}

        <div>
          <label
            htmlFor="login-identifier"
            className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
          >
            {isFaculty ? 'Username' : 'Username or Email'}
          </label>
          <input
            id="login-identifier"
            type="text"
            autoComplete="username"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder={isFaculty ? 'Enter faculty username' : 'Enter username or email'}
            className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] placeholder:text-[#64748B]/70 focus:border-[#0D9EAA] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
          >
            Password
          </label>
          <div className="relative mt-1">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="ui-control w-full border border-[#E2EAF3] bg-white pl-3 pr-10 text-[#183153] placeholder:text-[#64748B]/70 focus:border-[#0D9EAA] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute inset-y-0 right-0 flex w-9 cursor-pointer items-center justify-center text-[#64748B] hover:text-[#183153]"
            >
              {showPassword ? (
                <EyeOffIcon className="h-4 w-4" />
              ) : (
                <EyeIcon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {isFaculty ? (
          <p className="rounded-lg border border-[#E2EAF3] bg-[#F3F7FC] px-3 py-2 text-[length:var(--font-2xs)] leading-4 text-[#64748B]">
            Faculty access uses one shared demonstration credential configured for prototype review.
          </p>
        ) : null}

        <button
          type="submit"
          className="ui-control w-full cursor-pointer bg-[#0D9EAA] px-4 text-[length:var(--font-sm)] font-semibold text-white hover:bg-[#0A848F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9EAA] focus-visible:ring-offset-2"
        >
          Login
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2EAF3] pt-3 text-[length:var(--font-xs)]">
          <Link to="/" className="font-medium text-[#64748B] hover:text-[#183153]">
            ← Change role
          </Link>

          {!isFaculty ? (
            <Link
              to={`/signup/${roleId}`}
              className="font-semibold text-[#0D9EAA] hover:text-[#0A848F]"
            >
              Create {roleConfig.shortLabel} account
            </Link>
          ) : null}
        </div>
      </form>
    </AuthLayout>
  )
}
