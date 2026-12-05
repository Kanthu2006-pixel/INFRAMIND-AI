import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { StatCard } from '../components/dashboard/StatCard'
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  MonitorIcon,
  RefreshCwIcon,
  WifiOffIcon,
} from '../components/icons/DashboardIcons'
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
import type { ComputerRecord, ComputerStatus } from '../types/labContract'
import {
  buildWorkstationXlsxTemplateBuffer,
  validateXlsxComputerImport,
  type XlsxImportPreview,
} from '../utils/xlsxComputerImport'
import {
  findLaboratoryById,
  resolveTechnicianAssignedLabId,
} from '../utils/technicianAssignment'

const STATUS_BADGE: Record<
  ComputerStatus,
  { label: string; className: string; dot: string }
> = {
  online: {
    label: 'Online',
    className: 'bg-[#16A36A]/10 text-[#16A36A]',
    dot: 'bg-[#16A36A]',
  },
  offline: {
    label: 'Offline',
    className: 'bg-[#DC4545]/10 text-[#DC4545]',
    dot: 'bg-[#DC4545]',
  },
  maintenance: {
    label: 'Maintenance',
    className: 'bg-[#F59E0B]/15 text-[#B45309]',
    dot: 'bg-[#F59E0B]',
  },
}

export function LabSystemsPage() {
  const { session } = useAuth()
  const {
    dataset,
    isLoading,
    isMutating,
    error,
    refreshDataset,
    registerComputer,
    bulkImportComputers,
    updateComputerStatus,
    clearError,
  } = useLabData()

  const actorName =
    session?.roleId === 'lab-technician' ? session.displayName : 'R. Nair'
  const labs = dataset?.labs ?? []
  const users = dataset?.users ?? []

  const assignedLabId = resolveTechnicianAssignedLabId(
    session,
    actorName,
    users,
    labs,
  )
  const assignedLab = findLaboratoryById(assignedLabId, labs)

  const [registrationMode, setRegistrationMode] = useState<'single' | 'xlsx'>('single')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ComputerStatus>('all')
  const [selectedComputerId, setSelectedComputerId] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)

  // Single registration form state
  const [computerId, setComputerId] = useState('')
  const [hostname, setHostname] = useState('')
  const [ipAddress, setIpAddress] = useState('')
  const [osName, setOsName] = useState('Ubuntu Linux')
  const [osVersion, setOsVersion] = useState('24.04 LTS')
  const [processor, setProcessor] = useState('')
  const [ram, setRam] = useState('')
  const [storage, setStorage] = useState('')
  const [additionalSpecs, setAdditionalSpecs] = useState('')
  const [seatLabel, setSeatLabel] = useState('')
  const [computerStatus, setComputerStatus] = useState<ComputerStatus>('online')

  // Excel (.xlsx) bulk upload state
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [xlsxPreview, setXlsxPreview] = useState<XlsxImportPreview | null>(null)
  const [importSummary, setImportSummary] = useState<{
    fileName: string
    successCount: number
    failedCount: number
  } | null>(null)

  const labComputers =
    dataset && assignedLabId
      ? dataset.computers.filter((c) => c.labId === assignedLabId)
      : []

  const labImportHistory =
    dataset && assignedLabId
      ? dataset.importHistory.filter((item) => item.labId === assignedLabId)
      : []

  const q = searchQuery.trim().toLowerCase()
  const filteredComputers = labComputers.filter((c) => {
    if (statusFilter !== 'all' && c.status !== statusFilter) return false
    if (!q) return true
    return (
      c.id.toLowerCase().includes(q) ||
      c.hostname.toLowerCase().includes(q) ||
      c.ipAddress.toLowerCase().includes(q) ||
      c.processor.toLowerCase().includes(q) ||
      c.osName.toLowerCase().includes(q) ||
      c.seatLabel.toLowerCase().includes(q)
    )
  })

  const selectedComputer: ComputerRecord | null =
    (selectedComputerId
      ? labComputers.find((c) => c.id === selectedComputerId)
      : undefined) ??
    filteredComputers[0] ??
    labComputers[0] ??
    null

  const stats = {
    total: labComputers.length,
    online: labComputers.filter((c) => c.status === 'online').length,
    offline: labComputers.filter((c) => c.status === 'offline').length,
    attention: labComputers.filter((c) => c.status !== 'online').length,
  }

  const handleSingleRegister = async (event: FormEvent) => {
    event.preventDefault()
    setLocalError(null)
    setNotice(null)

    if (!assignedLabId) {
      setLocalError('No laboratory is assigned to your account.')
      return
    }

    const ok = await registerComputer({
      id: computerId,
      hostname,
      labId: assignedLabId,
      ipAddress,
      osName,
      osVersion,
      processor,
      ram,
      storage,
      additionalSpecs,
      seatLabel,
      status: computerStatus,
      actorLabId: assignedLabId,
      actorName,
    })

    if (ok) {
      setNotice(
        `Registered workstation ${computerId.trim().toUpperCase()} strictly under ${assignedLab?.name ?? assignedLabId}.`,
      )
      setSelectedComputerId(computerId.trim().toUpperCase())
      setComputerId('')
      setHostname('')
      setIpAddress('')
      setProcessor('')
      setRam('')
      setStorage('')
      setAdditionalSpecs('')
      setSeatLabel('')
    }
  }

  const handleDownloadTemplate = async () => {
    try {
      const buffer = await buildWorkstationXlsxTemplateBuffer(
        assignedLab?.code ?? 'LAB',
      )
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'inframind-lab-systems-template.xlsx'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch {
      setLocalError('Unable to generate Excel (.xlsx) template.')
    }
  }

  const handleXlsxFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    setLocalError(null)
    setImportSummary(null)
    const file = event.target.files?.[0]
    if (!file || !assignedLabId || !dataset) return

    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      setLocalError('Unsupported file format. Please upload an Excel .xlsx workbook.')
      return
    }

    try {
      const buffer = await file.arrayBuffer()
      const preview = await validateXlsxComputerImport(
        file.name,
        buffer,
        assignedLabId,
        dataset.computers,
      )
      setXlsxPreview(preview)
    } catch {
      setLocalError('Unable to read the selected Excel (.xlsx) workbook.')
    }
  }

  const handleConfirmXlsxImport = async () => {
    if (!xlsxPreview || !assignedLabId || xlsxPreview.validRows.length === 0) {
      return
    }
    setLocalError(null)

    const ok = await bulkImportComputers({
      labId: assignedLabId,
      actorLabId: assignedLabId,
      actorName,
      fileName: xlsxPreview.fileName,
      totalRows: xlsxPreview.rows.length,
      failedCount: xlsxPreview.invalidCount,
      computers: xlsxPreview.validRows,
    })

    if (ok) {
      setImportSummary({
        fileName: xlsxPreview.fileName,
        successCount: xlsxPreview.validRows.length,
        failedCount: xlsxPreview.invalidCount,
      })
      setNotice(
        `Excel import finished: ${xlsxPreview.validRows.length} computer(s) added to ${assignedLab?.code ?? assignedLabId}, ${xlsxPreview.invalidCount} skipped.`,
      )
      setXlsxPreview(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  if (isLoading && !dataset) {
    return (
      <PageContainer>
        <LoadingState label="Loading INFRAMIND AI Lab Systems inventory..." />
      </PageContainer>
    )
  }

  if (!assignedLabId || !assignedLab) {
    return (
      <PageContainer>
        <SectionHeader
          eyebrow="INFRAMIND AI · Lab Technician"
          title="Lab Systems"
          description="Manage workstation inventory for your assigned laboratory."
        />
        <EmptyState
          title="No assigned laboratory found"
          description="Contact a Super Admin in User Management to assign your technician account to a laboratory."
        />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <SectionHeader
        eyebrow={`INFRAMIND AI · Lab Systems · ${assignedLab.code}`}
        title="Lab Systems"
        description={`Register, bulk-import (.xlsx), and inspect workstations exclusively inside ${assignedLab.name}.`}
        actions={
          <button
            type="button"
            onClick={() => void refreshDataset()}
            disabled={isLoading}
            className="ui-control inline-flex cursor-pointer items-center gap-1.5 border border-[#E2EAF3] bg-white px-3.5 text-[length:var(--font-xs)] font-medium text-[#183153] shadow-2xs hover:bg-[#F3F7FC]"
          >
            <RefreshCwIcon className="h-3.5 w-3.5" />
            <span>Refresh systems</span>
          </button>
        }
      />

      {/* Read-only Assigned Laboratory banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0D9EAA]/30 bg-white px-4 py-3 text-[length:var(--font-xs)]">
        <div className="space-y-0.5">
          <p className="font-semibold text-[#183153]">
            Assigned Laboratory: <span className="text-[#0D9EAA]">{assignedLab.name}</span>
          </p>
          <p className="text-[#64748B]">
            Location: {assignedLab.location} · Technician: <strong className="text-[#183153]">{actorName}</strong> (Assignment locked — managed by Super Admin)
          </p>
        </div>
        <span className="rounded-full bg-[#E6F7F8] px-3 py-1 font-semibold text-[#123F68]">
          {assignedLab.code} Exclusive Scope
        </span>
      </div>

      <SimulatedDataBanner context="Computer online/offline telemetry is simulated demonstration data — no live host agent is connected." />

      {error || localError ? (
        <ErrorBanner
          message={localError || error || 'Action failed'}
          onDismiss={() => {
            setLocalError(null)
            clearError()
          }}
        />
      ) : null}

      {notice ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#16A36A]/30 bg-[#16A36A]/10 px-4 py-3 text-xs font-medium text-[#16A36A]">
          <div className="flex items-center gap-2">
            <CheckCircleIcon className="h-4 w-4" />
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

      {/* Horizontal KPI strip */}
      <section aria-label="Assigned lab summary" className="ui-stat-grid">
        <StatCard
          title="Registered Computers"
          value={stats.total}
          icon={<MonitorIcon className="h-5 w-5" />}
          statusLabel={assignedLab.code}
          tone="neutral"
          description="Assigned laboratory"
        />
        <StatCard
          title="Online (Simulated)"
          value={stats.online}
          icon={<CheckCircleIcon className="h-5 w-5" />}
          statusLabel="Simulated telemetry"
          tone="success"
          description="Operational sample"
        />
        <StatCard
          title="Offline (Simulated)"
          value={stats.offline}
          icon={<WifiOffIcon className="h-5 w-5" />}
          statusLabel="Unreachable"
          tone={stats.offline > 0 ? 'danger' : 'neutral'}
          description="Requires inspection"
        />
        <StatCard
          title="Requiring Attention"
          value={stats.attention}
          icon={<AlertTriangleIcon className="h-5 w-5" />}
          statusLabel="Offline / Maintenance"
          tone={stats.attention > 0 ? 'warning' : 'success'}
          description="Assigned lab queue"
        />
      </section>

      {/* Workstation Registration & CSV Bulk Import */}
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Register Workstations ({assignedLab.code})</CardTitle>
            <CardDescription>
              Every registered or imported computer is automatically locked to {assignedLab.name}.
            </CardDescription>
          </div>
          <div className="inline-flex rounded-lg border border-[#E2EAF3] bg-[#F3F7FC] p-0.5 text-[length:var(--font-xs)] font-medium">
            <button
              type="button"
              onClick={() => setRegistrationMode('single')}
              className={`cursor-pointer rounded-md px-3 py-1.5 ${
                registrationMode === 'single'
                  ? 'bg-[#0D9EAA] text-white'
                  : 'text-[#64748B] hover:text-[#183153]'
              }`}
            >
              Individual Registration
            </button>
            <button
              type="button"
              onClick={() => setRegistrationMode('xlsx')}
              className={`cursor-pointer rounded-md px-3 py-1.5 ${
                registrationMode === 'xlsx'
                  ? 'bg-[#0D9EAA] text-white'
                  : 'text-[#64748B] hover:text-[#183153]'
              }`}
            >
              Bulk Excel (.xlsx) Import
            </button>
          </div>
        </CardHeader>

        <CardContent>
          {registrationMode === 'single' ? (
            <form onSubmit={(e) => void handleSingleRegister(e)} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label htmlFor="sys-id" className="block text-xs font-medium text-[#183153]">
                    Computer ID <span className="text-[#DC4545]">*</span>
                  </label>
                  <input
                    id="sys-id"
                    type="text"
                    required
                    value={computerId}
                    onChange={(e) => setComputerId(e.target.value)}
                    placeholder={`e.g., ${assignedLab.code.replace('-', '')}-PC-35`}
                    className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="sys-host" className="block text-xs font-medium text-[#183153]">
                    Hostname <span className="text-[#DC4545]">*</span>
                  </label>
                  <input
                    id="sys-host"
                    type="text"
                    required
                    value={hostname}
                    onChange={(e) => setHostname(e.target.value)}
                    placeholder={`e.g., ${assignedLab.code.toLowerCase().replace('-', '')}-ws-35.campus.local`}
                    className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="sys-ip" className="block text-xs font-medium text-[#183153]">
                    IP Address <span className="text-[#DC4545]">*</span>
                  </label>
                  <input
                    id="sys-ip"
                    type="text"
                    required
                    value={ipAddress}
                    onChange={(e) => setIpAddress(e.target.value)}
                    placeholder="e.g., 10.24.101.45"
                    className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="sys-os" className="block text-xs font-medium text-[#183153]">
                    Operating System <span className="text-[#DC4545]">*</span>
                  </label>
                  <input
                    id="sys-os"
                    type="text"
                    required
                    value={osName}
                    onChange={(e) => setOsName(e.target.value)}
                    placeholder="Ubuntu Linux / Windows"
                    className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="sys-os-ver" className="block text-xs font-medium text-[#183153]">
                    OS Version <span className="text-[#DC4545]">*</span>
                  </label>
                  <input
                    id="sys-os-ver"
                    type="text"
                    required
                    value={osVersion}
                    onChange={(e) => setOsVersion(e.target.value)}
                    placeholder="e.g., 24.04 LTS"
                    className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="sys-cpu" className="block text-xs font-medium text-[#183153]">
                    Processor <span className="text-[#DC4545]">*</span>
                  </label>
                  <input
                    id="sys-cpu"
                    type="text"
                    required
                    value={processor}
                    onChange={(e) => setProcessor(e.target.value)}
                    placeholder="e.g., Intel Core i7-13700"
                    className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="sys-ram" className="block text-xs font-medium text-[#183153]">
                    RAM <span className="text-[#DC4545]">*</span>
                  </label>
                  <input
                    id="sys-ram"
                    type="text"
                    required
                    value={ram}
                    onChange={(e) => setRam(e.target.value)}
                    placeholder="e.g., 16 GB DDR5"
                    className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="sys-storage" className="block text-xs font-medium text-[#183153]">
                    Storage <span className="text-[#DC4545]">*</span>
                  </label>
                  <input
                    id="sys-storage"
                    type="text"
                    required
                    value={storage}
                    onChange={(e) => setStorage(e.target.value)}
                    placeholder="e.g., 512 GB NVMe SSD"
                    className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="sys-status" className="block text-xs font-medium text-[#183153]">
                    Initial Status (Simulated)
                  </label>
                  <select
                    id="sys-status"
                    value={computerStatus}
                    onChange={(e) => setComputerStatus(e.target.value as ComputerStatus)}
                    className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                  >
                    <option value="online">Online</option>
                    <option value="offline">Offline</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="sys-seat" className="block text-xs font-medium text-[#183153]">
                    Seat / Bench Label
                  </label>
                  <input
                    id="sys-seat"
                    type="text"
                    value={seatLabel}
                    onChange={(e) => setSeatLabel(e.target.value)}
                    placeholder="e.g., Row D · Seat 04"
                    className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="sys-specs" className="block text-xs font-medium text-[#183153]">
                    Additional Hardware Specifications
                  </label>
                  <input
                    id="sys-specs"
                    type="text"
                    value={additionalSpecs}
                    onChange={(e) => setAdditionalSpecs(e.target.value)}
                    placeholder="GPU, dual-monitor setup, capture cards, NIC details..."
                    className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2EAF3] bg-[#F3F7FC] px-3 py-2 text-xs text-[#64748B]">
                <span>
                  Target Laboratory: <strong className="text-[#183153]">{assignedLab.name}</strong> (Cannot be switched to another lab)
                </span>
                <button
                  type="submit"
                  disabled={isMutating}
                  className="ui-control cursor-pointer bg-[#0D9EAA] px-4 text-xs font-semibold text-white hover:bg-[#0A848F] disabled:opacity-60"
                >
                  {isMutating ? 'Registering...' : 'Register Computer'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-[#0D9EAA]/40 bg-[#F3F7FC] p-4">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#183153]">
                    Upload Workstation Excel Workbook (.xlsx) for {assignedLab.name}
                  </p>
                  <p className="text-[length:var(--font-2xs)] text-[#64748B]">
                    Required columns: <code className="text-[#123F68]">computer_id, hostname, ip_address, operating_system, os_version, processor, ram, storage, status</code>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleDownloadTemplate()}
                    className="ui-control cursor-pointer border border-[#E2EAF3] bg-white px-3 text-xs font-medium text-[#183153] hover:bg-[#E6F7F8]"
                  >
                    Download Excel Template (.xlsx)
                  </button>
                  <label className="ui-control inline-flex cursor-pointer items-center bg-[#0D9EAA] px-3.5 text-xs font-semibold text-white hover:bg-[#0A848F]">
                    <span>Choose Excel File (.xlsx)</span>
                    <input
                      ref={fileInputRef}
                      id="xlsx-upload-input"
                      type="file"
                      accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                      onChange={(e) => void handleXlsxFileChange(e)}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              {importSummary ? (
                <div className="rounded-lg border border-[#16A36A]/30 bg-[#16A36A]/10 px-4 py-3 text-xs text-[#183153]">
                  <span className="font-semibold text-[#16A36A]">Import Result ({importSummary.fileName}):</span>{' '}
                  {importSummary.successCount} registered successfully · {importSummary.failedCount} failed or skipped.
                </div>
              ) : null}

              {xlsxPreview ? (
                <div className="space-y-3 rounded-xl border border-[#E2EAF3] bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[#183153]">
                        Excel Preview: {xlsxPreview.fileName} ({xlsxPreview.sheetName})
                      </p>
                      <p className="text-xs text-[#64748B]">
                        {xlsxPreview.validRows.length} valid row(s) ready for {assignedLab.code} ·{' '}
                        {xlsxPreview.invalidCount} invalid/duplicate row(s) will be skipped
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setXlsxPreview(null)}
                        className="ui-control-sm cursor-pointer border border-[#E2EAF3] bg-white px-3 text-xs font-medium text-[#64748B] hover:text-[#183153]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isMutating || xlsxPreview.validRows.length === 0}
                        onClick={() => void handleConfirmXlsxImport()}
                        className="ui-control-sm cursor-pointer bg-[#0D9EAA] px-3.5 text-xs font-semibold text-white hover:bg-[#0A848F] disabled:opacity-50"
                      >
                        Import {xlsxPreview.validRows.length} Valid Computer(s)
                      </button>
                    </div>
                  </div>

                  {xlsxPreview.headerError ? (
                    <div className="rounded-lg border border-[#DC4545]/30 bg-[#DC4545]/10 px-3 py-2 text-xs font-medium text-[#DC4545]">
                      {xlsxPreview.headerError}
                    </div>
                  ) : (
                    <div className="ui-table-wrap">
                      <table className="w-full min-w-[600px] border-collapse text-left">
                        <thead>
                          <tr className="border-b border-[#E2EAF3] bg-[#F8FBFF] font-semibold uppercase tracking-wider text-[#64748B]">
                            <th className="ui-table-th">Row</th>
                            <th className="ui-table-th">Computer ID</th>
                            <th className="ui-table-th">Hostname</th>
                            <th className="ui-table-th">Specs</th>
                            <th className="ui-table-th">Validation</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2EAF3]">
                          {xlsxPreview.rows.map((row) => (
                            <tr key={`${row.rowNumber}-${row.rawId}`}>
                              <td className="ui-table-td text-xs text-[#64748B]">#{row.rowNumber}</td>
                              <td className="ui-table-td font-mono text-xs font-semibold text-[#123F68]">
                                {row.rawId}
                              </td>
                              <td className="ui-table-td text-xs text-[#183153]">
                                {row.rawHostname}
                                <span className="block text-[11px] text-[#64748B]">
                                  {row.rawIpAddress} · {row.rawStatus}
                                </span>
                              </td>
                              <td className="ui-table-td text-xs text-[#64748B]">
                                {row.rawOsName} {row.rawOsVersion} · {row.rawProcessor} · {row.rawRam}
                              </td>
                              <td className="ui-table-td text-xs">
                                {row.isValid ? (
                                  <span className="inline-flex rounded-full bg-[#16A36A]/10 px-2.5 py-0.5 font-medium text-[#16A36A]">
                                    Valid ({assignedLab.code})
                                  </span>
                                ) : (
                                  <span className="inline-block rounded-md bg-[#DC4545]/10 px-2.5 py-1 font-medium text-[#DC4545]">
                                    {row.reason}
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Assigned Lab Inventory & Hardware Inspector */}
      <div className="ui-grid grid-cols-1 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <Card>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="lab-sys-search" className="block text-xs font-medium text-[#64748B]">
                  Search assigned lab workstations
                </label>
                <input
                  id="lab-sys-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ID, hostname, IP, processor, OS..."
                  className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="lab-sys-status" className="block text-xs font-medium text-[#64748B]">
                  Filter by status (Simulated)
                </label>
                <select
                  id="lab-sys-status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | ComputerStatus)}
                  className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
                >
                  <option value="all">All statuses</option>
                  <option value="online">Online</option>
                  <option value="offline">Offline</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>{assignedLab.code} Workstations</CardTitle>
                <CardDescription>
                  Showing only computers registered under {assignedLab.name}.
                </CardDescription>
              </div>
              <span className="rounded-md bg-[#F3F7FC] px-2.5 py-1 text-xs font-medium text-[#64748B]">
                {filteredComputers.length} units
              </span>
            </CardHeader>
            <CardContent className="p-0">
              {filteredComputers.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    title="No workstations in this view"
                    description="Register a computer above or clear your search/status filters."
                  />
                </div>
              ) : (
                <div className="ui-table-wrap">
                  <table className="w-full min-w-[520px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#E2EAF3] bg-[#F8FBFF] font-semibold uppercase tracking-wider text-[#64748B]">
                        <th className="ui-table-th">Computer</th>
                        <th className="ui-table-th">OS / Hardware</th>
                        <th className="ui-table-th">Status (Sim.)</th>
                        <th className="ui-table-th text-right">Inspect</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2EAF3]">
                      {filteredComputers.map((computer) => {
                        const badge = STATUS_BADGE[computer.status]
                        const isSelected = selectedComputer?.id === computer.id
                        return (
                          <tr
                            key={computer.id}
                            className={isSelected ? 'bg-[#E6F7F8]/45' : 'hover:bg-[#F3F7FC]/70'}
                          >
                            <td className="ui-table-td">
                              <p className="font-mono text-xs font-semibold text-[#123F68]">
                                {computer.id}
                              </p>
                              <p className="text-[11px] text-[#64748B]">{computer.hostname}</p>
                            </td>
                            <td className="ui-table-td text-xs text-[#183153]">
                              <p className="font-medium">
                                {computer.osName} {computer.osVersion}
                              </p>
                              <p className="text-[11px] text-[#64748B]">
                                {computer.processor} · {computer.ram}
                              </p>
                            </td>
                            <td className="ui-table-td">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${badge.className}`}
                              >
                                <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                                {badge.label}
                              </span>
                            </td>
                            <td className="ui-table-td text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedComputerId(computer.id)}
                                className={`ui-control-sm cursor-pointer border px-2.5 font-medium ${
                                  isSelected
                                    ? 'border-[#0D9EAA] bg-[#E6F7F8] text-[#123F68]'
                                    : 'border-[#E2EAF3] bg-white text-[#183153] hover:bg-[#F3F7FC]'
                                }`}
                              >
                                {isSelected ? 'Selected' : 'Details'}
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

        {/* Computer Hardware Details */}
        <div className="xl:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>{selectedComputer ? selectedComputer.id : 'Computer Details'}</CardTitle>
              <CardDescription>
                {selectedComputer
                  ? `${selectedComputer.labName} · ${selectedComputer.seatLabel}`
                  : 'Select a workstation to inspect hardware details.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectedComputer ? (
                <>
                  <dl className="divide-y divide-[#E2EAF3] text-xs">
                    <div className="flex justify-between gap-2 py-2 first:pt-0">
                      <dt className="text-[#64748B]">Hostname</dt>
                      <dd className="font-mono font-medium text-[#183153]">
                        {selectedComputer.hostname}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 py-2">
                      <dt className="text-[#64748B]">IP Address</dt>
                      <dd className="font-mono text-[#183153]">{selectedComputer.ipAddress}</dd>
                    </div>
                    <div className="flex justify-between gap-2 py-2">
                      <dt className="text-[#64748B]">Operating System</dt>
                      <dd className="text-right text-[#183153]">
                        {selectedComputer.osName} ({selectedComputer.osVersion})
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 py-2">
                      <dt className="text-[#64748B]">Processor</dt>
                      <dd className="text-right text-[#183153]">{selectedComputer.processor}</dd>
                    </div>
                    <div className="flex justify-between gap-2 py-2">
                      <dt className="text-[#64748B]">RAM / Storage</dt>
                      <dd className="text-right text-[#183153]">
                        {selectedComputer.ram} / {selectedComputer.storage}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 py-2">
                      <dt className="text-[#64748B]">Additional Specs</dt>
                      <dd className="text-right text-[#183153]">
                        {selectedComputer.additionalSpecs}
                      </dd>
                    </div>
                  </dl>

                  <div className="space-y-2 border-t border-[#E2EAF3] pt-3">
                    <p className="text-xs font-semibold text-[#183153]">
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
                              'Lab Technician',
                              actorName,
                            )
                          }
                          className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium capitalize disabled:opacity-50 ${
                            selectedComputer.status === nextStatus
                              ? 'border-[#0D9EAA] bg-[#E6F7F8] text-[#123F68]'
                              : 'border-[#E2EAF3] bg-white text-[#183153] hover:bg-[#F3F7FC]'
                          }`}
                        >
                          {nextStatus}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs text-[#64748B]">No workstation selected.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Registration & Import History */}
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Registration &amp; Import History ({assignedLab.code})</CardTitle>
            <CardDescription>
              Audit of individual workstation registrations and bulk Excel (.xlsx) imports in {assignedLab.name}.
            </CardDescription>
          </div>
          <span className="rounded-md bg-[#F3F7FC] px-2.5 py-1 text-xs font-medium text-[#64748B]">
            {labImportHistory.length} events
          </span>
        </CardHeader>
        <CardContent className="p-0">
          {labImportHistory.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No registration history yet"
                description="Manual workstation registrations and Excel (.xlsx) uploads appear here."
              />
            </div>
          ) : (
            <div className="ui-table-wrap">
              <table className="w-full min-w-[540px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#E2EAF3] bg-[#F8FBFF] font-semibold uppercase tracking-wider text-[#64748B]">
                    <th className="ui-table-th">Timestamp</th>
                    <th className="ui-table-th">Source</th>
                    <th className="ui-table-th">Counts</th>
                    <th className="ui-table-th">Actor</th>
                    <th className="ui-table-th">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2EAF3]">
                  {labImportHistory.map((item) => (
                    <tr key={item.id}>
                      <td className="ui-table-td whitespace-nowrap text-xs text-[#64748B]">
                        {item.importedAt}
                      </td>
                      <td className="ui-table-td whitespace-nowrap">
                        <span className="rounded-md bg-[#E6F7F8] px-2 py-0.5 text-[11px] font-semibold uppercase text-[#123F68]">
                          {item.source}
                        </span>
                      </td>
                      <td className="ui-table-td whitespace-nowrap text-xs text-[#183153]">
                        <span className="font-semibold text-[#16A36A]">{item.successCount} ok</span>
                        {item.failedCount > 0 ? (
                          <span className="ml-1.5 font-semibold text-[#DC4545]">
                            · {item.failedCount} failed
                          </span>
                        ) : null}
                      </td>
                      <td className="ui-table-td text-xs font-medium text-[#183153]">
                        {item.importedByName}
                      </td>
                      <td className="ui-table-td text-xs text-[#64748B]">{item.notes}</td>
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
