import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircleIcon,
  MonitorIcon,
  RefreshCwIcon,
  WifiOffIcon,
} from '../components/icons/DashboardIcons'
import { WrenchIcon } from '../components/icons/NavIcons'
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
import type { ApprovedRole, ComputerRecord, ComputerStatus } from '../types/labContract'
import type { RoleId } from '../types/navigation'

interface SystemStatusPageProps {
  roleId: RoleId
}

const ROLE_LABELS: Record<RoleId, ApprovedRole> = {
  'super-admin': 'Super Admin',
  'lab-technician': 'Lab Technician',
  faculty: 'Faculty',
}

const STATUS_BADGE: Record<
  ComputerStatus,
  { label: string; className: string; dot: string }
> = {
  online: {
    label: 'Online',
    className: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80',
    dot: 'bg-emerald-600',
  },
  offline: {
    label: 'Offline',
    className: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/80',
    dot: 'bg-rose-600',
  },
  maintenance: {
    label: 'Maintenance',
    className: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/80',
    dot: 'bg-amber-500',
  },
}

export function SystemStatusPage({ roleId }: SystemStatusPageProps) {
  const {
    dataset,
    isLoading,
    isMutating,
    error,
    refreshDataset,
    updateComputerStatus,
    clearError,
  } = useLabData()

  const [searchQuery, setSearchQuery] = useState('')
  const [labFilter, setLabFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | ComputerStatus>('all')
  const [selectedComputerId, setSelectedComputerId] = useState<string | null>(null)

  const roleLabel = ROLE_LABELS[roleId]
  const canUpdateStatus = roleId === 'super-admin' || roleId === 'lab-technician'

  const filteredComputers = useMemo(() => {
    if (!dataset) return []
    const q = searchQuery.trim().toLowerCase()
    return dataset.computers.filter((computer) => {
      if (labFilter !== 'all' && computer.labId !== labFilter) return false
      if (statusFilter !== 'all' && computer.status !== statusFilter) return false
      if (!q) return true
      return (
        computer.id.toLowerCase().includes(q) ||
        computer.hostname.toLowerCase().includes(q) ||
        computer.labName.toLowerCase().includes(q) ||
        computer.ipAddress.toLowerCase().includes(q) ||
        computer.seatLabel.toLowerCase().includes(q)
      )
    })
  }, [dataset, labFilter, searchQuery, statusFilter])

  const selectedComputer: ComputerRecord | null = useMemo(() => {
    if (!dataset) return null
    if (selectedComputerId) {
      const found = dataset.computers.find((c) => c.id === selectedComputerId)
      if (found) return found
    }
    return filteredComputers[0] ?? null
  }, [dataset, filteredComputers, selectedComputerId])

  const selectedComputerIssues = useMemo(() => {
    if (!dataset || !selectedComputer) return []
    return dataset.issues.filter((issue) => issue.computerId === selectedComputer.id)
  }, [dataset, selectedComputer])

  const summary = useMemo(() => {
    const computers = dataset?.computers ?? []
    return {
      total: computers.length,
      online: computers.filter((c) => c.status === 'online').length,
      offline: computers.filter((c) => c.status === 'offline').length,
      maintenance: computers.filter((c) => c.status === 'maintenance').length,
    }
  }, [dataset])

  if (isLoading && !dataset) {
    return (
      <PageContainer>
        <LoadingState label="Loading simulated laboratory workstation inventory..." />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <SectionHeader
        eyebrow={`${roleLabel} Workspace`}
        title="System Status"
        description="Search laboratory workstations, filter by availability, and inspect simulated computer details."
        actions={
          <button
            type="button"
            onClick={() => void refreshDataset()}
            disabled={isLoading}
            className="ui-control inline-flex cursor-pointer items-center gap-1.5 border border-slate-200 bg-white px-3.5 text-[length:var(--font-xs)] font-medium text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCwIcon className="h-3.5 w-3.5" />
            <span>Refresh view</span>
          </button>
        }
      />

      <SimulatedDataBanner context="Workstation CPU, memory, disk, and heartbeat values below are simulated prototype records — no live monitoring agent is connected." />

      {error ? (
        <ErrorBanner message={error} onRetry={() => void refreshDataset()} onDismiss={clearError} />
      ) : null}

      {/* Summary strip */}
      <div className="ui-stat-grid">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Sample Units</span>
            <MonitorIcon className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-1 text-xl font-semibold text-slate-900">{summary.total}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Online (Simulated)</span>
            <CheckCircleIcon className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-1 text-xl font-semibold text-emerald-700">{summary.online}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Offline (Simulated)</span>
            <WifiOffIcon className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-1 text-xl font-semibold text-rose-700">{summary.offline}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Maintenance</span>
            <WrenchIcon className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-1 text-xl font-semibold text-amber-700">{summary.maintenance}</p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="computer-search" className="block text-xs font-medium text-slate-600">
              Search computers
            </label>
            <input
              id="computer-search"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Computer ID, hostname, IP, seat..."
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="lab-filter" className="block text-xs font-medium text-slate-600">
              Laboratory
            </label>
            <select
              id="lab-filter"
              value={labFilter}
              onChange={(event) => setLabFilter(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">All laboratories</option>
              {dataset?.labs.map((lab) => (
                <option key={lab.id} value={lab.id}>
                  {lab.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="status-filter" className="block text-xs font-medium text-slate-600">
              Status
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as 'all' | ComputerStatus)
              }
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">All statuses</option>
              <option value="online">Online</option>
              <option value="offline">Offline</option>
              <option value="maintenance">Maintenance</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Main list + Computer detail panel */}
      <div className="ui-grid grid-cols-1 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Workstation Inventory</CardTitle>
                <CardDescription>
                  Select a computer to inspect simulated telemetry and linked issues.
                </CardDescription>
              </div>
              <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                {filteredComputers.length} shown
              </span>
            </CardHeader>

            <CardContent className="p-0">
              {filteredComputers.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    title="No matching workstations"
                    description="Adjust your search query or laboratory/status filters to view sample computers."
                    action={
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('')
                          setLabFilter('all')
                          setStatusFilter('all')
                        }}
                        className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Clear filters
                      </button>
                    }
                  />
                </div>
              ) : (
                <div className="ui-table-wrap">
                  <table className="w-full min-w-[460px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 font-semibold uppercase tracking-wider text-slate-500">
                        <th scope="col" className="ui-table-th">
                          Computer
                        </th>
                        <th scope="col" className="ui-table-th">
                          Laboratory
                        </th>
                        <th scope="col" className="ui-table-th">
                          Status
                        </th>
                        <th scope="col" className="ui-table-th hidden sm:table-cell">
                          Network (Sim.)
                        </th>
                        <th scope="col" className="ui-table-th text-right">
                          Inspect
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredComputers.map((computer) => {
                        const badge = STATUS_BADGE[computer.status]
                        const isSelected = selectedComputer?.id === computer.id
                        return (
                          <tr
                            key={computer.id}
                            className={isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50/70'}
                          >
                            <td className="ui-table-td">
                              <p className="font-mono text-[length:var(--font-xs)] font-semibold text-slate-900">
                                {computer.id}
                              </p>
                              <p className="text-[length:var(--font-xs)] text-slate-500">{computer.seatLabel}</p>
                            </td>
                            <td className="ui-table-td text-[length:var(--font-xs)] text-slate-700">
                              {computer.labName}
                            </td>
                            <td className="ui-table-td">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[length:var(--font-xs)] font-medium ${badge.className}`}
                              >
                                <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                                {badge.label}
                              </span>
                            </td>
                            <td className="ui-table-td hidden text-[length:var(--font-xs)] capitalize text-slate-600 sm:table-cell">
                              {computer.telemetry.networkStatus}
                            </td>
                            <td className="ui-table-td text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedComputerId(computer.id)}
                                className={`ui-control-sm cursor-pointer border px-2.5 font-medium ${
                                  isSelected
                                    ? 'border-blue-300 bg-blue-50 text-blue-700'
                                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                }`}
                              >
                                {isSelected ? 'Selected' : 'View details'}
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Individual Computer Details */}
        <div className="xl:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>
                {selectedComputer ? selectedComputer.id : 'Computer Details'}
              </CardTitle>
              <CardDescription>
                {selectedComputer
                  ? `${selectedComputer.labName} · ${selectedComputer.seatLabel}`
                  : 'Select a workstation from the inventory table.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectedComputer ? (
                <>
                  <dl className="divide-y divide-slate-100 text-xs">
                    <div className="flex justify-between gap-2 py-2 first:pt-0">
                      <dt className="text-slate-500">Hostname</dt>
                      <dd className="font-mono font-medium text-slate-800">
                        {selectedComputer.hostname}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 py-2">
                      <dt className="text-slate-500">IP Address</dt>
                      <dd className="font-mono text-slate-800">
                        {selectedComputer.ipAddress}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 py-2">
                      <dt className="text-slate-500">Operating System</dt>
                      <dd className="text-right text-slate-800">
                        {selectedComputer.osVersion}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 py-2">
                      <dt className="text-slate-500">Last Heartbeat</dt>
                      <dd className="text-right text-slate-700">
                        {selectedComputer.telemetry.lastHeartbeatLabel}
                      </dd>
                    </div>
                  </dl>

                  {/* Simulated telemetry readout */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-slate-800">
                        Telemetry Snapshot
                      </p>
                      <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                        Simulated
                      </span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-md bg-white p-2 ring-1 ring-inset ring-slate-200">
                        <p className="text-[11px] text-slate-500">CPU</p>
                        <p className="mt-0.5 text-sm font-semibold text-slate-900">
                          {selectedComputer.telemetry.cpuUsagePercent !== null
                            ? `${selectedComputer.telemetry.cpuUsagePercent}%`
                            : 'N/A'}
                        </p>
                      </div>
                      <div className="rounded-md bg-white p-2 ring-1 ring-inset ring-slate-200">
                        <p className="text-[11px] text-slate-500">Memory</p>
                        <p className="mt-0.5 text-sm font-semibold text-slate-900">
                          {selectedComputer.telemetry.memoryUsagePercent !== null
                            ? `${selectedComputer.telemetry.memoryUsagePercent}%`
                            : 'N/A'}
                        </p>
                      </div>
                      <div className="rounded-md bg-white p-2 ring-1 ring-inset ring-slate-200">
                        <p className="text-[11px] text-slate-500">Disk</p>
                        <p className="mt-0.5 text-sm font-semibold text-slate-900">
                          {selectedComputer.telemetry.diskUsagePercent !== null
                            ? `${selectedComputer.telemetry.diskUsagePercent}%`
                            : 'N/A'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Role-specific actions */}
                  {canUpdateStatus ? (
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <p className="text-xs font-semibold text-slate-700">
                        Update Simulated Status
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {(['online', 'maintenance', 'offline'] as const).map((nextStatus) => (
                          <button
                            key={nextStatus}
                            type="button"
                            disabled={isMutating || selectedComputer.status === nextStatus}
                            onClick={() =>
                              void updateComputerStatus(
                                selectedComputer.id,
                                nextStatus,
                                roleLabel,
                                roleLabel,
                              )
                            }
                            className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium capitalize disabled:cursor-default disabled:opacity-50 ${
                              selectedComputer.status === nextStatus
                                ? 'border-blue-300 bg-blue-50 text-blue-700'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {nextStatus}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-slate-700">
                        Linked Issues ({selectedComputerIssues.length})
                      </p>
                      <Link
                        to={`/${roleId}/issue-solution?computerId=${encodeURIComponent(selectedComputer.id)}`}
                        className="text-xs font-medium text-blue-600 hover:text-blue-700"
                      >
                        {roleId === 'faculty' ? 'Report issue →' : 'Open Issue & Solution →'}
                      </Link>
                    </div>
                    {selectedComputerIssues.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No issues recorded for this workstation.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {selectedComputerIssues.map((issue) => (
                          <li
                            key={issue.id}
                            className="rounded-md border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono font-semibold text-slate-800">
                                {issue.id}
                              </span>
                              <span className="capitalize text-slate-600">
                                {issue.status.replace('_', ' ')}
                              </span>
                            </div>
                            <p className="mt-1 text-slate-700">{issue.title}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-500">
                  No workstation selected.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  )
}
