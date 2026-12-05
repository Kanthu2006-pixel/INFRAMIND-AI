import type { PrototypeSession } from '../types/auth'
import type { LaboratoryRecord, StaffUserRecord } from '../types/labContract'

export function resolveTechnicianAssignedLabId(
  session: PrototypeSession | null,
  displayName: string,
  users: readonly StaffUserRecord[],
  labs: readonly LaboratoryRecord[],
): string | undefined {
  const emailLower = session?.email?.trim().toLowerCase()
  const nameLower = displayName.trim().toLowerCase()

  const matchedUser = users.find(
    (u) =>
      u.role === 'Lab Technician' &&
      ((emailLower && u.email.toLowerCase() === emailLower) ||
        u.name.toLowerCase() === nameLower),
  )

  const candidateLabId = matchedUser?.assignedLabId ?? session?.assignedLabId
  if (candidateLabId && labs.some((l) => l.id === candidateLabId)) {
    return candidateLabId
  }

  return labs[0]?.id
}

export function findLaboratoryById(
  labId: string | undefined,
  labs: readonly LaboratoryRecord[],
): LaboratoryRecord | undefined {
  if (!labId) return undefined
  return labs.find((l) => l.id === labId)
}
