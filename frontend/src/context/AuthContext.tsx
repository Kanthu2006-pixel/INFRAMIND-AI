import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { apiRequest } from '../services/apiClient'
import { ACCESS_TOKEN_KEY, AUTH_SESSION_KEY } from '../services/apiClient'
import type { AuthResult, PrototypeSession } from '../types/auth'
import type { RoleId } from '../types/navigation'
import { AuthContext } from './useAuth'

interface AuthResponse {
  accessToken: string
  user: { id: string; name: string; username: string; email: string; role: string; assignedLabId?: string | null }
}

function readSession(): PrototypeSession | null {
  try {
    const token = window.localStorage.getItem(ACCESS_TOKEN_KEY)
    const value = window.localStorage.getItem(AUTH_SESSION_KEY)
    const session = value ? JSON.parse(value) as PrototypeSession : null
    return token && session && !session.isPrototypePreview ? session : null
  } catch {
    return null
  }
}

function roleId(role: string): RoleId {
  if (role === 'Super Admin') return 'super-admin'
  if (role === 'Lab Technician') return 'lab-technician'
  return 'faculty'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<PrototypeSession | null>(readSession)

  const commitSession = useCallback((next: PrototypeSession | null, token?: string) => {
    setSession(next)
    if (next && token) window.localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(next))
    else window.localStorage.removeItem(AUTH_SESSION_KEY)
    if (token) window.localStorage.setItem(ACCESS_TOKEN_KEY, token)
    else window.localStorage.removeItem(ACCESS_TOKEN_KEY)
  }, [])

  const acceptResponse = useCallback((response: AuthResponse) => {
    const next: PrototypeSession = {
      roleId: roleId(response.user.role),
      displayName: response.user.name,
      username: response.user.username,
      email: response.user.email,
      assignedLabId: response.user.assignedLabId ?? undefined,
      isPrototypePreview: false,
      signedInAt: new Date().toISOString(),
    }
    commitSession(next, response.accessToken)
  }, [commitSession])

  const loginWithRole = useCallback(async (selectedRole: RoleId, identifier: string, password: string): Promise<AuthResult> => {
    if (!identifier.trim() || !password) return { ok: false, error: 'Enter both username or email and password.' }
    try {
      const role = selectedRole === 'super-admin' ? 'Super Admin' : selectedRole === 'lab-technician' ? 'Lab Technician' : 'Faculty'
      const result = selectedRole === 'faculty'
        ? await apiRequest<AuthResponse>('/auth/faculty-login', { method: 'POST', body: JSON.stringify({ username: identifier, password }) })
        : await apiRequest<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify({ identifier, password, role }) })
      acceptResponse(result)
      return { ok: true }
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Unable to sign in.' }
    }
  }, [acceptResponse])

  const registerSuperAdmin = useCallback(async (input: { fullName: string; email: string; username: string; password: string; confirmPassword: string; setupCode: string }): Promise<AuthResult> => {
    if (input.password.length < 8) return { ok: false, error: 'Password must be at least 8 characters long.' }
    if (input.password !== input.confirmPassword) return { ok: false, error: 'Passwords do not match.' }
    try {
      const result = await apiRequest<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify({ name: input.fullName, email: input.email, username: input.username, password: input.password, role: 'Super Admin', setupCode: input.setupCode, department: 'Campus Administration' }) })
      acceptResponse(result)
      return { ok: true }
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Registration failed.' }
    }
  }, [acceptResponse])

  const registerLabTechnician = useCallback(async (input: { fullName: string; email: string; username: string; assignedLabId: string; password: string; confirmPassword: string }): Promise<AuthResult> => {
    if (!input.assignedLabId.trim()) return { ok: false, error: 'Select exactly one assigned laboratory.' }
    if (input.password.length < 8) return { ok: false, error: 'Password must be at least 8 characters long.' }
    if (input.password !== input.confirmPassword) return { ok: false, error: 'Passwords do not match.' }
    try {
      const result = await apiRequest<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify({ name: input.fullName, email: input.email, username: input.username, password: input.password, role: 'Lab Technician', assignedLabId: input.assignedLabId, department: 'Laboratory Support' }) })
      acceptResponse(result)
      return { ok: true }
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Registration failed.' }
    }
  }, [acceptResponse])

  const updateAccountAssignedLab = useCallback((_emailOrName: string, _assignedLabId: string) => undefined, [])
  const logout = useCallback(() => commitSession(null), [commitSession])

  useEffect(() => {
    const handleExpiredSession = () => commitSession(null)
    window.addEventListener('inframind:session-expired', handleExpiredSession)
    return () => window.removeEventListener('inframind:session-expired', handleExpiredSession)
  }, [commitSession])

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === ACCESS_TOKEN_KEY && !event.newValue) setSession(null)
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  return <AuthContext.Provider value={{ session, loginWithRole, registerSuperAdmin, registerLabTechnician, updateAccountAssignedLab, logout }}>{children}</AuthContext.Provider>
}
