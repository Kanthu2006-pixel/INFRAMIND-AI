import type { RoleId } from './navigation'

export interface PrototypeSession {
  roleId: RoleId
  displayName: string
  username: string
  isPrototypePreview: boolean
  signedInAt: string
}

export interface RegisteredPrototypeAccount {
  id: string
  roleId: 'super-admin' | 'lab-technician'
  fullName: string
  email: string
  username: string
  /** Non-cryptographic prototype digest — plaintext passwords are never stored in localStorage. */
  verifier: string
  createdAt: string
}

export interface AuthResult {
  ok: boolean
  error?: string
}
