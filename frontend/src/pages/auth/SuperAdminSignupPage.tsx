import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { EyeIcon, EyeOffIcon } from '../../components/icons/DashboardIcons'
import { useAuth } from '../../context/useAuth'
import { AuthLayout } from './AuthLayout'

export function SuperAdminSignupPage() {
  const navigate = useNavigate()
  const { registerSuperAdmin } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [setupCode, setSetupCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    const result = await registerSuperAdmin({
      fullName,
      email,
      username,
      password,
      confirmPassword,
      setupCode,
    })
    if (!result.ok) {
      setError(result.error ?? 'Registration failed.')
      return
    }
    navigate('/super-admin')
  }

  return (
    <AuthLayout
      roleBadge="Super Admin · Controlled Sign-Up"
      title="Create Super Admin Account"
      subtitle="Requires the prototype invitation/setup code to prevent unrestricted Super Admin registration."
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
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
            htmlFor="sa-fullname"
            className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
          >
            Full Name
          </label>
          <input
            id="sa-fullname"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g., A. Sharma"
            className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="sa-email"
              className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
            >
              Email
            </label>
            <input
              id="sa-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@inframind.edu"
              className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="sa-username"
              className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
            >
              Username
            </label>
            <input
              id="sa-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin.user"
              className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="sa-setup-code"
            className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
          >
            Prototype Invitation / Setup Code
          </label>
          <input
            id="sa-setup-code"
            type="text"
            required
            value={setupCode}
            onChange={(e) => setSetupCode(e.target.value)}
            placeholder="Enter authorized setup code"
            className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="sa-password"
              className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
            >
              Password
            </label>
            <div className="relative mt-1">
              <input
                id="sa-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="ui-control w-full border border-[#E2EAF3] bg-white pl-3 pr-9 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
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

          <div>
            <label
              htmlFor="sa-confirm-password"
              className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
            >
              Confirm Password
            </label>
            <input
              id="sa-confirm-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          className="ui-control w-full cursor-pointer bg-[#0D9EAA] px-4 text-[length:var(--font-sm)] font-semibold text-white hover:bg-[#0A848F]"
        >
          Create account
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2EAF3] pt-3 text-[length:var(--font-xs)]">
          <Link to="/" className="font-medium text-[#64748B] hover:text-[#183153]">
            ← Role selection
          </Link>
          <Link
            to="/login/super-admin"
            className="font-semibold text-[#0D9EAA] hover:text-[#0A848F]"
          >
            Back to Super Admin Login
          </Link>
        </div>
      </form>
    </AuthLayout>
  )
}
