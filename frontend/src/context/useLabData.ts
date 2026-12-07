import { createContext, useContext } from 'react'
import type {
  ApprovedRole,
  BulkImportComputersPayload,
  ComputerStatus,
  CreateIssuePayload,
  CreateUserPayload,
  DemoSimulationPreset,
  DetectionRunRecord,
  DiagnosticProcessingState,
  IssueStatus,
  PrototypeSettings,
  RegisterComputerPayload,
  SoftwareDecisionPayload,
  UpdatePhysicalInspectionPayload,
  WorkspaceDataset,
} from '../types/labContract'
import type { RoleId } from '../types/navigation'

export interface LabDataContextValue {
  dataset: WorkspaceDataset | null
  isLoading: boolean
  isMutating: boolean
  error: string | null
  refreshDataset: () => Promise<void>
  resetDemoData: () => Promise<void>
  runMonitoringCycle: (
    triggerSource: DetectionRunRecord['triggerSource'],
    actorName: string,
  ) => Promise<boolean>
  simulateAbnormalCondition: (
    preset: DemoSimulationPreset,
    actorName: string,
    targetLabId?: string,
  ) => Promise<boolean>
  registerComputer: (payload: RegisterComputerPayload) => Promise<boolean>
  bulkImportComputers: (payload: BulkImportComputersPayload) => Promise<boolean>
  createIssue: (payload: CreateIssuePayload) => Promise<boolean>
  updateIssueStatus: (
    issueId: string,
    status: IssueStatus,
    actorRole: ApprovedRole,
    actorName: string,
  ) => Promise<boolean>
  assignIssue: (
    issueId: string,
    assigneeName: string,
    actorRole: ApprovedRole,
    actorName: string,
  ) => Promise<boolean>
  runRuleDiagnostic: (
    issueId: string,
    actorRole: ApprovedRole,
    actorName: string,
    requestedState?: DiagnosticProcessingState,
  ) => Promise<boolean>
  updateDiagnosticState: (
    issueId: string,
    nextState: DiagnosticProcessingState,
    actorRole: ApprovedRole,
    actorName: string,
  ) => Promise<boolean>
  verifySoftwareIssue: (issueId: string, actorRole: ApprovedRole, actorName: string) => Promise<{ ok: boolean; outcome?: 'verified' | 'failed' | 'inconclusive'; summary: string }>
  decideSoftwareIssue: (payload: SoftwareDecisionPayload) => Promise<boolean>
  updatePhysicalInspection: (
    payload: UpdatePhysicalInspectionPayload,
  ) => Promise<boolean>
  updateComputerStatus: (
    computerId: string,
    status: ComputerStatus,
    actorRole: ApprovedRole,
    actorName: string,
  ) => Promise<boolean>
  createStaffUser: (
    payload: CreateUserPayload,
    actorRole: ApprovedRole,
    actorName: string,
  ) => Promise<boolean>
  syncRegisteredTechnicianUser: (input: {
    name: string
    email: string
    assignedLabId: string
  }) => Promise<boolean>
  toggleStaffUserStatus: (
    userId: string,
    actorRole: ApprovedRole,
    actorName: string,
  ) => Promise<boolean>
  updateStaffUserRole: (
    userId: string,
    role: ApprovedRole,
    actorRole: ApprovedRole,
    actorName: string,
  ) => Promise<boolean>
  updateTechnicianLabAssignment: (
    userId: string,
    assignedLabId: string,
    actorRole: ApprovedRole,
    actorName: string,
  ) => Promise<boolean>
  markNotificationRead: (notificationId: string) => Promise<boolean>
  markNotificationGroupRead: (notificationIds: readonly string[]) => Promise<boolean>
  markAllNotificationsRead: (
    roleId: RoleId,
    displayName: string,
    assignedLabId?: string,
  ) => Promise<boolean>
  updateSettings: (
    partial: Partial<
      Omit<PrototypeSettings, 'gmailIntegrationStatus' | 'updatedAt'>
    >,
    actorRole: ApprovedRole,
    actorName: string,
  ) => Promise<boolean>
  clearError: () => void
}

export const LabDataContext = createContext<LabDataContextValue | null>(null)

export function useLabData(): LabDataContextValue {
  const ctx = useContext(LabDataContext)
  if (!ctx) {
    throw new Error('useLabData must be used inside LabDataProvider')
  }
  return ctx
}
