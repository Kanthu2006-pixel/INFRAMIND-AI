import { useCallback, useState, type ReactNode } from 'react'
import {
  FACULTY_SHARED_CREDENTIALS,
  PROTOTYPE_DEMO_SEED_USERS,
  SUPER_ADMIN_SETUP_CODE,
} from '../config/authConfig'
import type {
  AuthResult,
  PrototypeSession,
  RegisteredPrototypeAccount,
} from '../types/auth'
import type { RoleId } from '../types/navigation'
import { AuthContext } from './useAuth'

const SESSION_KEY = 'inframind_prototype_session_v1'
const ACCOUNTS_KEY = 'inframind_prototype_accounts_v1'

/**
 * Non-cryptographic deterministic demo verifier so plaintext passwords
 * are never written to localStorage in this frontend prototype.
 */
function demoDigest(value: string): string {
  let hash = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return `demo-${(hash >>> 0).toString(16)}`
}

const DEFAULT_ACCOUNTS: readonly RegisteredPrototypeAccount[] = [
  {
    id: 'AUTH-SA-1',
    roleId: 'super-admin',
    fullName: PROTOTYPE_DEMO_SEED_USERS.superAdmin.fullName,
    email: PROTOTYPE_DEMO_SEED_USERS.superAdmin.email,
    username: PROTOTYPE_DEMO_SEED_USERS.superAdmin.username,
    verifier: demoDigest(PROTOTYPE_DEMO_SEED_USERS.superAdmin.demoPasscode),
    createdAt: '2026-12-01',
  },
  {
    id: 'AUTH-LT-1',
    roleId: 'lab-technician',
    fullName: PROTOTYPE_DEMO_SEED_USERS.labTechnician.fullName,
    email: PROTOTYPE_DEMO_SEED_USERS.labTechnician.email,
    username: PROTOTYPE_DEMO_SEED_USERS.labTechnician.username,
    assignedLabId: PROTOTYPE_DEMO_SEED_USERS.labTechnician.assignedLabId,
    verifier: demoDigest(PROTOTYPE_DEMO_SEED_USERS.labTechnician.demoPasscode),
    createdAt: '2026-12-01',
  },
  {
    id: 'AUTH-LT-2',
    roleId: 'lab-technician',
    fullName: PROTOTYPE_DEMO_SEED_USERS.secondLabTechnician.fullName,
    email: PROTOTYPE_DEMO_SEED_USERS.secondLabTechnician.email,
    username: PROTOTYPE_DEMO_SEED_USERS.secondLabTechnician.username,
    assignedLabId: PROTOTYPE_DEMO_SEED_USERS.secondLabTechnician.assignedLabId,
    verifier: demoDigest(PROTOTYPE_DEMO_SEED_USERS.secondLabTechnician.demoPasscode),
    createdAt: '2026-12-01',
  },
]

function migrateAccount(account: RegisteredPrototypeAccount): RegisteredPrototypeAccount {
  if (account.roleId !== 'lab-technician') return account
  if (account.assignedLabId) return account
  return {
    ...account,
    assignedLabId: PROTOTYPE_DEMO_SEED_USERS.labTechnician.assignedLabId,
  }
}

function loadAccounts(): RegisteredPrototypeAccount[] {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY)
    if (!raw) return [...DEFAULT_ACCOUNTS]
    const parsed = JSON.parse(raw) as RegisteredPrototypeAccount[]
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [...DEFAULT_ACCOUNTS]
    }
    const migrated = parsed.map(migrateAccount)
    for (const seed of DEFAULT_ACCOUNTS) {
      if (
        !migrated.some(
          (item) => item.username.toLowerCase() === seed.username.toLowerCase(),
        )
      ) {
        migrated.push(seed)
      }
    }
    return migrated
  } catch {
    return [...DEFAULT_ACCOUNTS]
  }
}

function saveAccounts(accounts: RegisteredPrototypeAccount[]): void {
  try {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
  } catch {
    // Ignore storage quota errors in prototype mode
  }
}

function loadSession(): PrototypeSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PrototypeSession
    if (parsed.roleId === 'lab-technician' && !parsed.assignedLabId) {
      return {
        ...parsed,
        assignedLabId: PROTOTYPE_DEMO_SEED_USERS.labTechnician.assignedLabId,
      }
    }
    return parsed
  } catch {
    return null
  }
}

function saveSession(session: PrototypeSession | null): void {
  try {
    if (!session) {
      window.localStorage.removeItem(SESSION_KEY)
    } else {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    }
  } catch {
    // Ignore storage errors
  }
}

const PREVIEW_USERS: Record<
  RoleId,
  { displayName: string; username: string; email?: string; assignedLabId?: string }
> = {
  'super-admin': {
    displayName: PROTOTYPE_DEMO_SEED_USERS.superAdmin.fullName,
    username: PROTOTYPE_DEMO_SEED_USERS.superAdmin.username,
    email: PROTOTYPE_DEMO_SEED_USERS.superAdmin.email,
  },
  'lab-technician': {
    displayName: PROTOTYPE_DEMO_SEED_USERS.labTechnician.fullName,
    username: PROTOTYPE_DEMO_SEED_USERS.labTechnician.username,
    email: PROTOTYPE_DEMO_SEED_USERS.labTechnician.email,
    assignedLabId: PROTOTYPE_DEMO_SEED_USERS.labTechnician.assignedLabId,
  },
  faculty: {
    displayName: FACULTY_SHARED_CREDENTIALS.displayName,
    username: FACULTY_SHARED_CREDENTIALS.username,
  },
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<PrototypeSession | null>(() => loadSession())
  const [accounts, setAccounts] = useState<RegisteredPrototypeAccount[]>(() =>
    loadAccounts(),
  )

  const commitSession = useCallback((next: PrototypeSession | null) => {
    setSession(next)
    saveSession(next)
  }, [])

  const loginWithRole = useCallback(
    (roleId: RoleId, identifier: string, password: string): AuthResult => {
      const normalized = identifier.trim().toLowerCase()
      if (!normalized || !password) {
        return { ok: false, error: 'Enter both username or email and password.' }
      }

      if (roleId === 'faculty') {
        if (
          normalized === FACULTY_SHARED_CREDENTIALS.username.toLowerCase() &&
          password === FACULTY_SHARED_CREDENTIALS.password
        ) {
          commitSession({
            roleId: 'faculty',
            displayName: FACULTY_SHARED_CREDENTIALS.displayName,
            username: FACULTY_SHARED_CREDENTIALS.username,
            isPrototypePreview: false,
            signedInAt: new Date().toISOString(),
          })
          return { ok: true }
        }
        return {
          ok: false,
          error: 'Invalid shared Faculty demonstration credentials.',
        }
      }

      const matched = accounts.find(
        (acc) =>
          acc.roleId === roleId &&
          (acc.username.toLowerCase() === normalized ||
            acc.email.toLowerCase() === normalized),
      )

      if (!matched || matched.verifier !== demoDigest(password)) {
        return {
          ok: false,
          error: 'Invalid username/email or password for the selected role.',
        }
      }

      const assignedLabId =
        roleId === 'lab-technician'
          ? matched.assignedLabId ||
            PROTOTYPE_DEMO_SEED_USERS.labTechnician.assignedLabId
          : undefined

      commitSession({
        roleId,
        displayName: matched.fullName,
        username: matched.username,
        email: matched.email,
        assignedLabId,
        isPrototypePreview: false,
        signedInAt: new Date().toISOString(),
      })
      return { ok: true }
    },
    [accounts, commitSession],
  )

  const registerSuperAdmin = useCallback(
    (input: {
      fullName: string
      email: string
      username: string
      password: string
      confirmPassword: string
      setupCode: string
    }): AuthResult => {
      if (input.setupCode.trim() !== SUPER_ADMIN_SETUP_CODE) {
        return {
          ok: false,
          error: 'Invalid Super Admin setup/invitation code.',
        }
      }
      if (
        !input.fullName.trim() ||
        !input.email.trim() ||
        !input.username.trim()
      ) {
        return { ok: false, error: 'All registration fields are required.' }
      }
      if (input.password.length < 6) {
        return {
          ok: false,
          error: 'Password must be at least 6 characters long.',
        }
      }
      if (input.password !== input.confirmPassword) {
        return { ok: false, error: 'Passwords do not match.' }
      }

      const normalizedUsername = input.username.trim().toLowerCase()
      const normalizedEmail = input.email.trim().toLowerCase()
      if (
        accounts.some(
          (a) =>
            a.username.toLowerCase() === normalizedUsername ||
            a.email.toLowerCase() === normalizedEmail,
        )
      ) {
        return {
          ok: false,
          error: 'An account with this username or email already exists.',
        }
      }

      const newAccount: RegisteredPrototypeAccount = {
        id: `AUTH-SA-${Date.now()}`,
        roleId: 'super-admin',
        fullName: input.fullName.trim(),
        email: input.email.trim(),
        username: input.username.trim(),
        verifier: demoDigest(input.password),
        createdAt: new Date().toISOString().slice(0, 10),
      }

      const nextAccounts = [newAccount, ...accounts]
      setAccounts(nextAccounts)
      saveAccounts(nextAccounts)

      commitSession({
        roleId: 'super-admin',
        displayName: newAccount.fullName,
        username: newAccount.username,
        email: newAccount.email,
        isPrototypePreview: false,
        signedInAt: new Date().toISOString(),
      })
      return { ok: true }
    },
    [accounts, commitSession],
  )

  const registerLabTechnician = useCallback(
    (input: {
      fullName: string
      email: string
      username: string
      assignedLabId: string
      password: string
      confirmPassword: string
    }): AuthResult => {
      if (
        !input.fullName.trim() ||
        !input.email.trim() ||
        !input.username.trim()
      ) {
        return { ok: false, error: 'All registration fields are required.' }
      }
      if (!input.assignedLabId.trim()) {
        return {
          ok: false,
          error: 'Assigned Laboratory is required. Select exactly one laboratory.',
        }
      }
      if (input.password.length < 6) {
        return {
          ok: false,
          error: 'Password must be at least 6 characters long.',
        }
      }
      if (input.password !== input.confirmPassword) {
        return { ok: false, error: 'Passwords do not match.' }
      }

      const normalizedUsername = input.username.trim().toLowerCase()
      const normalizedEmail = input.email.trim().toLowerCase()
      if (
        accounts.some(
          (a) =>
            a.username.toLowerCase() === normalizedUsername ||
            a.email.toLowerCase() === normalizedEmail,
        )
      ) {
        return {
          ok: false,
          error: 'An account with this username or campus email already exists.',
        }
      }

      const newAccount: RegisteredPrototypeAccount = {
        id: `AUTH-LT-${Date.now()}`,
        roleId: 'lab-technician',
        fullName: input.fullName.trim(),
        email: input.email.trim(),
        username: input.username.trim(),
        assignedLabId: input.assignedLabId.trim(),
        verifier: demoDigest(input.password),
        createdAt: new Date().toISOString().slice(0, 10),
      }

      const nextAccounts = [newAccount, ...accounts]
      setAccounts(nextAccounts)
      saveAccounts(nextAccounts)

      commitSession({
        roleId: 'lab-technician',
        displayName: newAccount.fullName,
        username: newAccount.username,
        email: newAccount.email,
        assignedLabId: newAccount.assignedLabId,
        isPrototypePreview: false,
        signedInAt: new Date().toISOString(),
      })
      return { ok: true }
    },
    [accounts, commitSession],
  )

  const updateAccountAssignedLab = useCallback(
    (emailOrName: string, assignedLabId: string) => {
      const normalized = emailOrName.trim().toLowerCase()
      const nextAccounts = accounts.map((acc) => {
        if (
          acc.roleId === 'lab-technician' &&
          (acc.email.toLowerCase() === normalized ||
            acc.fullName.toLowerCase() === normalized)
        ) {
          return { ...acc, assignedLabId }
        }
        return acc
      })
      setAccounts(nextAccounts)
      saveAccounts(nextAccounts)

      if (
        session?.roleId === 'lab-technician' &&
        (session.email?.toLowerCase() === normalized ||
          session.displayName.toLowerCase() === normalized)
      ) {
        commitSession({ ...session, assignedLabId })
      }
    },
    [accounts, commitSession, session],
  )

  const switchRolePreview = useCallback(
    (roleId: RoleId) => {
      const defaults = PREVIEW_USERS[roleId]
      commitSession({
        roleId,
        displayName: defaults.displayName,
        username: defaults.username,
        email: defaults.email,
        assignedLabId: defaults.assignedLabId,
        isPrototypePreview: true,
        signedInAt: new Date().toISOString(),
      })
    },
    [commitSession],
  )

  const logout = useCallback(() => {
    commitSession(null)
  }, [commitSession])

  return (
    <AuthContext.Provider
      value={{
        session,
        loginWithRole,
        registerSuperAdmin,
        registerLabTechnician,
        updateAccountAssignedLab,
        switchRolePreview,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
