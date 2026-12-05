/**
 * Centralized Prototype Authentication Configuration for INFRAMIND AI.
 *
 * IMPORTANT PROTOTYPE LIMITATION:
 * This is a frontend-only demonstration mechanism using localStorage.
 * It does NOT provide real backend authentication, cryptographic password security,
 * or server-enforced authorization.
 */

export const SUPER_ADMIN_SETUP_CODE = 'INFRAMIND-ADMIN-2026'

/**
 * Shared Faculty demonstration credentials.
 * Configurable here in one single location; not displayed openly on the Faculty login page.
 */
export const FACULTY_SHARED_CREDENTIALS = {
  username: 'faculty.demo',
  password: 'InfraFaculty#2026',
  displayName: 'Faculty Member',
} as const

export const PROTOTYPE_DEMO_SEED_USERS = {
  superAdmin: {
    fullName: 'A. Sharma',
    email: 'a.sharma@inframind.edu',
    username: 'superadmin',
    demoPasscode: 'InfraAdmin#2026',
  },
  labTechnician: {
    fullName: 'R. Nair',
    email: 'r.nair@inframind.edu',
    username: 'technician',
    assignedLabId: 'lab-cs-101',
    demoPasscode: 'InfraTech#2026',
  },
  secondLabTechnician: {
    fullName: 'K. Patel',
    email: 'k.patel@inframind.edu',
    username: 'kpatel.tech',
    assignedLabId: 'lab-se-302',
    demoPasscode: 'InfraTech#2026',
  },
} as const
