import { useMemo, useState } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/Card'
import { PageContainer } from '../components/ui/PageContainer'
import { SectionHeader } from '../components/ui/SectionHeader'
import {
  EmptyState,
  ErrorBanner,
  LoadingState,
  SimulatedDataBanner,
} from '../components/ui/WorkspaceStateNotice'
import { useAuth } from '../context/useAuth'
import { useLabData } from '../context/useLabData'
import type { ApprovedRole } from '../types/labContract'

const APPROVED_ROLES: readonly ApprovedRole[] = [
  'Super Admin',
  'Lab Technician',
  'Faculty',
]

export function UserManagementPage() {
  const { session, updateAccountAssignedLab } = useAuth()
  const {
    dataset,
    isLoading,
    isMutating,
    error,
    refreshDataset,
    toggleStaffUserStatus,
    updateStaffUserRole,
    updateTechnicianLabAssignment,
    clearError,
  } = useLabData()

  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | ApprovedRole>('all')
  const [notice, setNotice] = useState<string | null>(null)

  const labs = useMemo(() => dataset?.labs ?? [], [dataset?.labs])
  const actorName = session?.displayName || 'A. Sharma'

  const filteredUsers = useMemo(() => {
    if (!dataset) return []
    const q = searchQuery.trim().toLowerCase()
    return dataset.users.filter((user) => {
      if (roleFilter !== 'all' && user.role !== roleFilter) return false
      if (!q) return true
      const labName =
        labs.find((l) => l.id === user.assignedLabId)?.name.toLowerCase() ?? ''
      return (
        user.name.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q) ||
        user.department.toLowerCase().includes(q) ||
        user.role.toLowerCase().includes(q) ||
        labName.includes(q)
      )
    })
  }, [dataset, labs, roleFilter, searchQuery])

  const handleLabAssignmentChange = async (
    userId: string,
    userEmail: string,
    userName: string,
    labId: string,
  ) => {
    const ok = await updateTechnicianLabAssignment(
      userId,
      labId,
      'Super Admin',
      actorName,
    )
    if (ok) {
      updateAccountAssignedLab(userEmail, labId)
      const labLabel = labs.find((l) => l.id === labId)?.name ?? labId
      setNotice(`Assigned Lab Technician ${userName} to ${labLabel}.`)
    }
  }

  if (isLoading && !dataset) {
    return (
      <PageContainer>
        <LoadingState label="Loading INFRAMIND AI authorized staff directory..." />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <SectionHeader
        eyebrow="INFRAMIND AI · Super Admin"
        title="User Management"
        description="Manage authorized campus staff directory records across the three approved roles and assign Lab Technicians to exactly one laboratory."
      />

      <SimulatedDataBanner context="Staff directory prototype only — real authentication, passwords, and server-side access control belong to a later phase." />

      {error ? (
        <ErrorBanner
          message={error}
          onRetry={() => void refreshDataset()}
          onDismiss={clearError}
        />
      ) : null}

      {notice ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#16A36A]/30 bg-[#16A36A]/10 px-4 py-3 text-xs font-medium text-[#16A36A]">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="cursor-pointer hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      <Card>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="staff-search"
              className="block text-[length:var(--font-xs)] font-medium text-[#64748B]"
            >
              Search staff
            </label>
            <input
              id="staff-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, email, lab, department..."
              className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] placeholder:text-[#64748B]/70 focus:border-[#0D9EAA] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="staff-role-filter"
              className="block text-[length:var(--font-xs)] font-medium text-[#64748B]"
            >
              Filter by role
            </label>
            <select
              id="staff-role-filter"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | ApprovedRole)}
              className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
            >
              <option value="all">All approved roles</option>
              {APPROVED_ROLES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Authorized Campus Staff</CardTitle>
            <CardDescription>
              Only Super Admin, Lab Technician, and Faculty roles are supported. Each Lab Technician is assigned to one laboratory.
            </CardDescription>
          </div>
          <span className="rounded-md bg-[#F3F7FC] px-2.5 py-1 text-[length:var(--font-2xs)] font-medium text-[#64748B]">
            {filteredUsers.length} records
          </span>
        </CardHeader>

        <CardContent className="p-0">
          {filteredUsers.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No matching staff records"
                description="Adjust search or role filters to view directory entries."
              />
            </div>
          ) : (
            <div className="ui-table-wrap">
              <table className="w-full min-w-[640px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#E2EAF3] bg-[#F8FBFF] font-semibold uppercase tracking-wider text-[#64748B]">
                    <th scope="col" className="ui-table-th">
                      Staff Member
                    </th>
                    <th scope="col" className="ui-table-th">
                      Role
                    </th>
                    <th scope="col" className="ui-table-th">
                      Assigned Laboratory
                    </th>
                    <th scope="col" className="ui-table-th hidden lg:table-cell">
                      Department
                    </th>
                    <th scope="col" className="ui-table-th">
                      Status
                    </th>
                    <th scope="col" className="ui-table-th text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2EAF3]">
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-[#F3F7FC]/70">
                      <td className="ui-table-td">
                        <p className="font-medium text-[#183153]">{user.name}</p>
                        <p className="text-[length:var(--font-xs)] text-[#64748B]">
                          {user.email}
                        </p>
                      </td>
                      <td className="ui-table-td">
                        <select
                          aria-label={`Role for ${user.name}`}
                          value={user.role}
                          disabled={isMutating}
                          onChange={(e) =>
                            void updateStaffUserRole(
                              user.id,
                              e.target.value as ApprovedRole,
                              'Super Admin',
                              actorName,
                            )
                          }
                          className="ui-control-sm border border-[#E2EAF3] bg-white px-2 font-medium text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                        >
                          {APPROVED_ROLES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="ui-table-td">
                        {user.role === 'Lab Technician' ? (
                          <select
                            aria-label={`Assigned laboratory for ${user.name}`}
                            value={user.assignedLabId ?? ''}
                            disabled={isMutating}
                            onChange={(e) =>
                              void handleLabAssignmentChange(
                                user.id,
                                user.email,
                                user.name,
                                e.target.value,
                              )
                            }
                            className="ui-control-sm max-w-[14rem] border border-[#E2EAF3] bg-white px-2 text-[length:var(--font-xs)] font-medium text-[#123F68] focus:border-[#0D9EAA] focus:outline-none"
                          >
                            {labs.map((lab) => (
                              <option key={lab.id} value={lab.id}>
                                {lab.code} — {lab.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-[length:var(--font-xs)] text-[#64748B]">
                            Campus-wide / N/A
                          </span>
                        )}
                      </td>
                      <td className="ui-table-td hidden text-[length:var(--font-xs)] text-[#64748B] lg:table-cell">
                        {user.department}
                      </td>
                      <td className="ui-table-td">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[length:var(--font-2xs)] font-medium ${
                            user.isActive
                              ? 'bg-[#16A36A]/10 text-[#16A36A]'
                              : 'bg-slate-100 text-[#64748B]'
                          }`}
                        >
                          {user.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="ui-table-td text-right">
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() =>
                            void toggleStaffUserStatus(
                              user.id,
                              'Super Admin',
                              actorName,
                            )
                          }
                          className="ui-control-sm cursor-pointer border border-[#E2EAF3] bg-white px-3 font-medium text-[#183153] hover:bg-[#F3F7FC]"
                        >
                          {user.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </PageContainer>
  )
}
