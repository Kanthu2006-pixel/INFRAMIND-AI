import type { Workbook } from 'exceljs'
import type {
  ComputerRecord,
  ComputerStatus,
  RegisterComputerPayload,
} from '../types/labContract'

export const REQUIRED_XLSX_COLUMNS = [
  'computer_id',
  'hostname',
  'ip_address',
  'operating_system',
  'os_version',
  'processor',
  'ram',
  'storage',
  'status',
] as const

export const XLSX_ALL_COLUMNS = [
  ...REQUIRED_XLSX_COLUMNS,
  'additional_specs',
  'seat_label',
] as const

const IPV4_REGEX =
  /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/

export type XlsxValidatedRowInput = Omit<
  RegisterComputerPayload,
  'labId' | 'actorLabId' | 'actorName'
>

export interface XlsxPreviewRow {
  rowNumber: number
  isValid: boolean
  reason?: string
  rawId: string
  rawHostname: string
  rawIpAddress: string
  rawOsName: string
  rawOsVersion: string
  rawProcessor: string
  rawRam: string
  rawStorage: string
  rawStatus: string
  parsed?: XlsxValidatedRowInput
}

export interface XlsxImportPreview {
  fileName: string
  sheetName: string
  missingHeaders: string[]
  headerError: string | null
  rows: XlsxPreviewRow[]
  validRows: XlsxValidatedRowInput[]
  invalidCount: number
}

async function createWorkbook(): Promise<Workbook> {
  const mod = (await import('exceljs')) as unknown as {
    Workbook?: new () => Workbook
    default?: { Workbook?: new () => Workbook }
  }
  const WorkbookCtor = mod.Workbook ?? mod.default?.Workbook
  if (!WorkbookCtor) {
    throw new Error('ExcelJS Workbook constructor is unavailable in browser bundle.')
  }
  return new WorkbookCtor()
}

function normalizeHeaderName(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
}

function extractCellText(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' || typeof value === 'boolean') return String(value).trim()
  if (typeof value === 'object') {
    const record = value as {
      text?: unknown
      result?: unknown
      richText?: { text: string }[]
    }
    if (typeof record.text === 'string') return record.text.trim()
    if (record.result !== undefined && record.result !== null) {
      return String(record.result).trim()
    }
    if (Array.isArray(record.richText)) {
      return record.richText.map((part) => part.text).join('').trim()
    }
  }
  return String(value).trim()
}

export async function buildWorkstationXlsxTemplateBuffer(
  labCode: string,
): Promise<ArrayBuffer> {
  const wb = await createWorkbook()
  const sheet = wb.addWorksheet('Workstations')

  const prefix = labCode.replace('-', '')
  const hostPrefix = labCode.toLowerCase().replace('-', '')

  sheet.addRow([...XLSX_ALL_COLUMNS])
  sheet.addRow([
    `${prefix}-PC-30`,
    `${hostPrefix}-ws-30.campus.local`,
    '10.24.101.40',
    'Ubuntu Linux',
    '24.04 LTS',
    'Intel Core i7-13700',
    '16 GB DDR5',
    '512 GB NVMe SSD',
    'Dual DisplayPort, 1GbE NIC',
    'online',
    'Row D · Seat 01',
  ])
  sheet.addRow([
    `${prefix}-PC-31`,
    `${hostPrefix}-ws-31.campus.local`,
    '10.24.101.41',
    'Windows',
    'Windows 11 Education 23H2',
    'Intel Core i7-13700',
    '16 GB DDR5',
    '512 GB NVMe SSD',
    'Standard lab image',
    'offline',
    'Row D · Seat 02',
  ])

  const headerRow = sheet.getRow(1)
  headerRow.font = { bold: true }

  const out = await wb.xlsx.writeBuffer()
  if (out instanceof ArrayBuffer) {
    return out
  }
  const bytes = new Uint8Array(out as ArrayLike<number>)
  return bytes.buffer
}

export async function validateXlsxComputerImport(
  fileName: string,
  buffer: ArrayBuffer,
  assignedLabId: string,
  existingComputers: readonly ComputerRecord[],
): Promise<XlsxImportPreview> {
  const wb = await createWorkbook()
  await wb.xlsx.load(buffer)

  const sheet = wb.worksheets[0]
  if (!sheet || sheet.rowCount < 2) {
    return {
      fileName,
      sheetName: sheet?.name ?? 'Sheet1',
      missingHeaders: [],
      headerError:
        'Excel workbook (.xlsx) must contain a header row and at least one workstation row.',
      rows: [],
      validRows: [],
      invalidCount: 0,
    }
  }

  const headerRow = sheet.getRow(1)
  const headerIndex = new Map<string, number>()
  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    const norm = normalizeHeaderName(extractCellText(cell.value))
    if (norm && !headerIndex.has(norm)) {
      headerIndex.set(norm, colNumber)
    }
  })

  const missingHeaders = REQUIRED_XLSX_COLUMNS.filter(
    (col) => !headerIndex.has(col),
  )

  if (missingHeaders.length > 0) {
    return {
      fileName,
      sheetName: sheet.name,
      missingHeaders: [...missingHeaders],
      headerError: `Missing required Excel column(s): ${missingHeaders.join(', ')}. Download the .xlsx template for exact columns.`,
      rows: [],
      validRows: [],
      invalidCount: 0,
    }
  }

  const seenIds = new Set(existingComputers.map((c) => c.id.toUpperCase()))
  const seenHosts = new Set(
    existingComputers.map((c) => c.hostname.toLowerCase()),
  )

  const previewRows: XlsxPreviewRow[] = []
  const validRows: XlsxValidatedRowInput[] = []
  let invalidCount = 0

  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber += 1) {
    const row = sheet.getRow(rowNumber)
    const getCell = (col: string): string => {
      const colIdx = headerIndex.get(col)
      if (!colIdx) return ''
      return extractCellText(row.getCell(colIdx).value)
    }

    const rawId = getCell('computer_id')
    const rawHostname = getCell('hostname')
    const rawIpAddress = getCell('ip_address')
    const rawOsName = getCell('operating_system')
    const rawOsVersion = getCell('os_version')
    const rawProcessor = getCell('processor')
    const rawRam = getCell('ram')
    const rawStorage = getCell('storage')
    const rawSpecs = getCell('additional_specs')
    const rawStatus = getCell('status').toLowerCase()
    const rawSeat = getCell('seat_label')
    const rawLabId = getCell('lab_id') || getCell('laboratory_id')

    // Skip completely empty trailing Excel rows
    if (
      !rawId &&
      !rawHostname &&
      !rawIpAddress &&
      !rawOsName &&
      !rawProcessor &&
      !rawStatus
    ) {
      continue
    }

    const errors: string[] = []
    if (rawLabId && rawLabId !== assignedLabId) {
      errors.push(
        `Lab mismatch ("${rawLabId}"): technician can only import into assigned lab.`,
      )
    }
    if (!rawId) errors.push('Missing computer_id')
    if (!rawHostname) errors.push('Missing hostname')
    if (!rawIpAddress || !IPV4_REGEX.test(rawIpAddress)) {
      errors.push('Invalid IPv4 ip_address')
    }
    if (!rawOsName) errors.push('Missing operating_system')
    if (!rawOsVersion) errors.push('Missing os_version')
    if (!rawProcessor) errors.push('Missing processor')
    if (!rawRam) errors.push('Missing ram')
    if (!rawStorage) errors.push('Missing storage')
    if (
      rawStatus !== 'online' &&
      rawStatus !== 'offline' &&
      rawStatus !== 'maintenance'
    ) {
      errors.push('status must be online, offline, or maintenance')
    }

    const upperId = rawId.toUpperCase()
    const lowerHost = rawHostname.toLowerCase()
    if (upperId && seenIds.has(upperId)) {
      errors.push(`Duplicate computer_id "${upperId}"`)
    }
    if (lowerHost && seenHosts.has(lowerHost)) {
      errors.push(`Duplicate hostname "${lowerHost}"`)
    }

    if (errors.length > 0) {
      invalidCount += 1
      previewRows.push({
        rowNumber,
        isValid: false,
        reason: errors.join(' · '),
        rawId: rawId || '(blank)',
        rawHostname: rawHostname || '(blank)',
        rawIpAddress,
        rawOsName,
        rawOsVersion,
        rawProcessor,
        rawRam,
        rawStorage,
        rawStatus: rawStatus || '(blank)',
      })
      continue
    }

    seenIds.add(upperId)
    seenHosts.add(lowerHost)

    const validEntry: XlsxValidatedRowInput = {
      id: upperId,
      hostname: lowerHost,
      ipAddress: rawIpAddress,
      osName: rawOsName,
      osVersion: rawOsVersion,
      processor: rawProcessor,
      ram: rawRam,
      storage: rawStorage,
      additionalSpecs: rawSpecs || 'Standard lab configuration',
      seatLabel: rawSeat || undefined,
      status: rawStatus as ComputerStatus,
    }

    validRows.push(validEntry)
    previewRows.push({
      rowNumber,
      isValid: true,
      rawId: upperId,
      rawHostname: lowerHost,
      rawIpAddress,
      rawOsName,
      rawOsVersion,
      rawProcessor,
      rawRam,
      rawStorage,
      rawStatus,
      parsed: validEntry,
    })
  }

  return {
    fileName,
    sheetName: sheet.name,
    missingHeaders: [],
    headerError: null,
    rows: previewRows,
    validRows,
    invalidCount,
  }
}
