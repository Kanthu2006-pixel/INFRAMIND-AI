import { useMemo, useState, type FormEvent } from 'react'
import { CheckCircleIcon } from '../components/icons/DashboardIcons'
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
import { useLabData } from '../context/useLabData'
import type { ApprovedRole } from '../types/labContract'

const APPROVED_ROLES: readonly ApprovedRole[] = [
  'Super Admin',
  'Lab Technician',
  'Faculty',
]

export function UserManagementPage() {
  const {
    dataset,
    isLoading,
    isMutating,
    error,
    refreshDataset,
    createStaffUser,
    toggleStaffUserStatus,
    updateStaffUserRole,
    clearError,
  } = useLabData()

  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | ApprovedRole>('all')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<ApprovedRole>('Lab Technician')
  const [department, setDepartment] = useState('')
  const [notice, setNotice] = useState<string | null>(null)

  const filteredUsers = useMemo(() => {
    if (!dataset) return []
    const q = searchQuery.trim().toLowerCase()
    return dataset.users.filter((user) => {
      if (roleFilter !== 'all' && user.role !== roleFilter) return false
      if (!q) return true
      return (
        user.id.toLowerCase().includes(q) ||
        user.name.toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q) ||
        user.department.toLowerCase().includes(q)
      )
    })
  }, [dataset, roleFilter, searchQuery])

  const handleAddUser = async (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim() || !email.trim()) return
    const ok = await createStaffUser(
      { name, email, role, department },
      'Super Admin',
      'A. Sharma',
    )
    if (ok) {
      setNotice(`Added ${role} directory entry for ${name.trim()}.`)
      setName('')
      setEmail('')
      setDepartment('')
    }
  }

  if (isLoading && !dataset) {
    return (
      <PageContainer>
        <LoadingState label="Loading authorized staff directory..." />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <SectionHeader
        eyebrow="Super Admin Workspace"
        title="User Management"
        description="Manage authorized campus staff directory records across the three approved roles: Super Admin, Lab Technician, and Faculty."
      />

      <SimulatedDataBanner context="Staff directory prototype only — real authentication, passwords, and session access control belong to a later phase." />

      {error ? (
        <ErrorBanner message={error} onRetry={() => void refreshDataset()} onDismiss={clearError} />
      ) : null}

      {notice ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircleIcon className="h-4 w-4 text-emerald-600" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="cursor-pointer hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      <div className="ui-grid grid-cols-1 xl:grid-cols-3">
        {/* Staff Directory Table */}
        <div className="space-y-4 xl:col-span-2">
          <Card>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, email, department..."
                aria-label="Search staff users"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
              />
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as 'all' | ApprovedRole)}
                aria-label="Filter by role"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="all">All approved roles</option>
                {APPROVED_ROLES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>Authorized Campus Staff</CardTitle>
                <CardDescription>
                  Only Super Admin, Lab Technician, and Faculty roles are supported.
                </CardDescription>
              </div>
              <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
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
                  <table className="w-full min-w-[460px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 font-semibold uppercase tracking-wider text-slate-500">
                        <th scope="col" className="ui-table-th">
                          Staff Member
                        </th>
                        <th scope="col" className="ui-table-th">
                          Role
                        </th>
                        <th scope="col" className="ui-table-th hidden sm:table-cell">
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
                    <tbody className="divide-y divide-slate-100">
                      {filteredUsers.map((user) => (
                        <tr key={user.id} className="hover:bg-slate-50/70">
                          <td className="ui-table-td">
                            <p className="font-medium text-slate-900">{user.name}</p>
                            <p className="text-[length:var(--font-xs)] text-slate-500">{user.email}</p>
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
                                  'A. Sharma',
                                )
                              }
                              className="ui-control-sm border border-slate-200 bg-white px-2 font-medium text-slate-800"
                            >
                              {APPROVED_ROLES.map((item) => (
                                <option key={item} value={item}>
                                  {item}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="ui-table-td hidden text-[length:var(--font-xs)] text-slate-600 sm:table-cell">
                            {user.department}
                          </td>
                          <td className="ui-table-td">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[length:var(--font-xs)] font-medium ${
                                user.isActive
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-slate-100 text-slate-600'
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
                                  'A. Sharma',
                                )
                              }
                              className="ui-control-sm cursor-pointer border border-slate-200 bg-white px-2.5 font-medium text-slate-700 hover:bg-slate-50"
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
        </div>

        {/* Add Staff Member Form */}
        <div className="xl:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Add Staff Directory Record</CardTitle>
              <CardDescription>
                Create a prototype record using only approved staff roles.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void handleAddUser(e)} className="space-y-3.5">
                <div>
                  <label htmlFor="new-user-name" className="block text-xs font-medium text-slate-700">
                    Full Name
                  </label>
                  <input
                    id="new-user-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Dr. N. Verma"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label htmlFor="new-user-email" className="block text-xs font-medium text-slate-700">
                    Campus Email
                  </label>
                  <input
                    id="new-user-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@campus-lab.edu"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label htmlFor="new-user-role" className="block text-xs font-medium text-slate-700">
                    Approved Role
                  </label>
                  <select
                    id="new-user-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as ApprovedRole)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    {APPROVED_ROLES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="new-user-dept" className="block text-xs font-medium text-slate-700">
                    Department
                  </label>
                  <input
                    id="new-user-dept"
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g., Computer Science"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isMutating}
                  className="w-full cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {isMutating ? 'Adding...' : 'Add Staff Record'}
                </button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
