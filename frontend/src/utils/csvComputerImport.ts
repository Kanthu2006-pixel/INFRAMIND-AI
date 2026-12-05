import type { ComputerRecord, ComputerStatus, RegisterComputerPayload } from '../types/labContract'

export const REQUIRED_CSV_COLUMNS = [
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

export const WORKSTATION_CSV_TEMPLATE = [
  'computer_id,hostname,ip_address,operating_system,os_version,processor,ram,storage,additional_specs,status,seat_label',
  'CS101-PC-30,cs101-ws-30.campus.local,10.24.101.40,Ubuntu Linux,24.04 LTS,Intel Core i7-13700,16 GB DDR5,512 GB NVMe SSD,"Dual DisplayPort, 1GbE NIC",online,Row D · Seat 01',
  'CS101-PC-31,cs101-ws-31.campus.local,10.24.101.41,Windows,Windows 11 Education 23H2,Intel Core i7-13700,16 GB DDR5,512 GB NVMe SSD,Standard lab image,offline,Row D · Seat 02',
].join('\n')

const IPV4_REGEX =
  /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/

export type CsvValidatedRowInput = Omit<
  RegisterComputerPayload,
  'labId' | 'actorLabId' | 'actorName'
>

export interface CsvPreviewRow {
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
  parsed?: CsvValidatedRowInput
}

export interface CsvImportPreview {
  fileName: string
  missingHeaders: string[]
  headerError: string | null
  rows: CsvPreviewRow[]
  validRows: CsvValidatedRowInput[]
  invalidCount: number
}

function normalizeHeaderName(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
}

export function parseCsvText(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let currentRow: string[] = []
  let currentCell = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    const next = text[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"'
        i += 1
      } else if (ch === '"') {
        inQuotes = false
      } else {
        currentCell += ch
      }
      continue
    }

    if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      currentRow.push(currentCell.trim())
      currentCell = ''
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentCell.trim())
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow)
      }
      currentRow = []
      currentCell = ''
      i += 1
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentCell.trim())
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow)
      }
      currentRow = []
      currentCell = ''
    } else {
      currentCell += ch
    }
  }

  currentRow.push(currentCell.trim())
  if (currentRow.some((cell) => cell.length > 0)) {
    rows.push(currentRow)
  }

  return rows
}

export function validateCsvComputerImport(
  fileName: string,
  csvText: string,
  assignedLabId: string,
  existingComputers: readonly ComputerRecord[],
): CsvImportPreview {
  const parsedRows = parseCsvText(csvText)
  if (parsedRows.length < 2) {
    return {
      fileName,
      missingHeaders: [],
      headerError:
        'CSV file must contain a header row and at least one workstation row.',
      rows: [],
      validRows: [],
      invalidCount: 0,
    }
  }

  const rawHeaders = parsedRows[0].map(normalizeHeaderName)
  const headerIndex = new Map<string, number>()
  rawHeaders.forEach((h, idx) => {
    if (h && !headerIndex.has(h)) {
      headerIndex.set(h, idx)
    }
  })

  const missingHeaders = REQUIRED_CSV_COLUMNS.filter(
    (col) => !headerIndex.has(col),
  )

  if (missingHeaders.length > 0) {
    return {
      fileName,
      missingHeaders: [...missingHeaders],
      headerError: `Missing required CSV column(s): ${missingHeaders.join(', ')}. Download the template for exact headers.`,
      rows: [],
      validRows: [],
      invalidCount: 0,
    }
  }

  const getCell = (cells: string[], col: string): string => {
    const idx = headerIndex.get(col)
    if (idx === undefined) return ''
    return (cells[idx] ?? '').trim()
  }

  const seenIds = new Set(existingComputers.map((c) => c.id.toUpperCase()))
  const seenHosts = new Set(
    existingComputers.map((c) => c.hostname.toLowerCase()),
  )

  const previewRows: CsvPreviewRow[] = []
  const validRows: CsvValidatedRowInput[] = []
  let invalidCount = 0

  for (let r = 1; r < parsedRows.length; r += 1) {
    const cells = parsedRows[r]
    const rawId = getCell(cells, 'computer_id')
    const rawHostname = getCell(cells, 'hostname')
    const rawIpAddress = getCell(cells, 'ip_address')
    const rawOsName = getCell(cells, 'operating_system')
    const rawOsVersion = getCell(cells, 'os_version')
    const rawProcessor = getCell(cells, 'processor')
    const rawRam = getCell(cells, 'ram')
    const rawStorage = getCell(cells, 'storage')
    const rawSpecs = getCell(cells, 'additional_specs')
    const rawStatus = getCell(cells, 'status').toLowerCase()
    const rawSeat = getCell(cells, 'seat_label')
    const rawLabId = getCell(cells, 'lab_id') || getCell(cells, 'laboratory_id')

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
        rowNumber: r + 1,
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

    const validEntry: CsvValidatedRowInput = {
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
      rowNumber: r + 1,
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
    missingHeaders: [],
    headerError: null,
    rows: previewRows,
    validRows,
    invalidCount,
  }
}
