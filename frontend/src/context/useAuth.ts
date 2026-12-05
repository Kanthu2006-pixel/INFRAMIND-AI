import { createContext, useContext } from 'react'
import type { AuthResult, PrototypeSession } from '../types/auth'
import type { RoleId } from '../types/navigation'

export interface AuthContextValue {
  session: PrototypeSession | null
  loginWithRole: (
    roleId: RoleId,
    identifier: string,
    password: string,
  ) => AuthResult
  registerSuperAdmin: (input: {
    fullName: string
    email: string
    username: string
    password: string
    confirmPassword: string
    setupCode: string
  }) => AuthResult
  registerLabTechnician: (input: {
    fullName: string
    email: string
    username: string
    assignedLabId: string
    password: string
    confirmPassword: string
  }) => AuthResult
  updateAccountAssignedLab: (emailOrName: string, assignedLabId: string) => void
  switchRolePreview: (roleId: RoleId) => void
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
