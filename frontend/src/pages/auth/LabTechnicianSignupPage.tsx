import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { EyeIcon, EyeOffIcon } from '../../components/icons/DashboardIcons'
import { useAuth } from '../../context/useAuth'
import { useLabData } from '../../context/useLabData'
import { AuthLayout } from './AuthLayout'

export function LabTechnicianSignupPage() {
  const navigate = useNavigate()
  const { registerLabTechnician } = useAuth()
  const { dataset, syncRegisteredTechnicianUser } = useLabData()

  const labs = dataset?.labs ?? []

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [assignedLabId, setAssignedLabId] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    if (!assignedLabId.trim()) {
      setError('Please select one Assigned Laboratory before creating your account.')
      return
    }

    const result = await registerLabTechnician({
      fullName,
      email,
      username,
      assignedLabId,
      password,
      confirmPassword,
    })
    if (!result.ok) {
      setError(result.error ?? 'Registration failed.')
      return
    }

    await syncRegisteredTechnicianUser({
      name: fullName,
      email,
      assignedLabId,
    })

    navigate('/lab-technician')
  }

  return (
    <AuthLayout
      roleBadge="Lab Technician · Sign-Up"
      title="Create Lab Technician Account"
      subtitle="Register a Lab Technician prototype account bound to one assigned campus laboratory."
    >
      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-3.5">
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
            htmlFor="lt-fullname"
            className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
          >
            Full Name
          </label>
          <input
            id="lt-fullname"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g., R. Nair"
            className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="lt-email"
              className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
            >
              Campus Email
            </label>
            <input
              id="lt-email"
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
              htmlFor="lt-username"
              className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
            >
              Username
            </label>
            <input
              id="lt-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="tech.user"
              className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="lt-assigned-lab"
            className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
          >
            Assigned Laboratory <span className="text-[#DC4545]">*</span>
          </label>
          <select
            id="lt-assigned-lab"
            required
            value={assignedLabId}
            onChange={(e) => setAssignedLabId(e.target.value)}
            className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
          >
            <option value="">Select exactly one assigned laboratory...</option>
            {labs.map((lab) => (
              <option key={lab.id} value={lab.id}>
                {lab.code} — {lab.name} ({lab.location})
              </option>
            ))}
          </select>
          <p className="mt-1 text-[length:var(--font-2xs)] text-[#64748B]">
            Technicians manage workstations and receive notifications exclusively for their assigned laboratory. Only Super Admin can reassign laboratories later.
          </p>
        </div>

        <div className="rounded-lg border border-[#E2EAF3] bg-[#F3F7FC] px-3 py-2 text-[length:var(--font-2xs)] text-[#64748B]">
          Assigned Role: <strong className="text-[#183153]">Lab Technician</strong> (Super Admin registration is restricted to the Super Admin portal).
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="lt-password"
              className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
            >
              Password
            </label>
            <div className="relative mt-1">
              <input
                id="lt-password"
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
              htmlFor="lt-confirm-password"
              className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
            >
              Confirm Password
            </label>
            <input
              id="lt-confirm-password"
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
            to="/login/lab-technician"
            className="font-semibold text-[#0D9EAA] hover:text-[#0A848F]"
          >
            Back to Lab Technician Login
          </Link>
        </div>
      </form>
    </AuthLayout>
  )
}
