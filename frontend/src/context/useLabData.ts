import { createContext, useContext } from 'react'
import type {
  ApprovedRole,
  BulkImportComputersPayload,
  ComputerStatus,
  CreateIssuePayload,
  CreateUserPayload,
  DiagnosticProcessingState,
  IssueStatus,
  PrototypeSettings,
  RegisterComputerPayload,
  RepairDecisionPayload,
  SubmitRepairRequestPayload,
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
  submitRepairRequest: (payload: SubmitRepairRequestPayload) => Promise<boolean>
  decideRepairRequest: (payload: RepairDecisionPayload) => Promise<boolean>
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
  markAllNotificationsRead: (
    roleId: RoleId,
    displayName: string,
    assignedLabId?: string,
  ) => Promise<boolean>
  updateSettings: (
    partial: Partial<
      Omit<
        PrototypeSettings,
        'requireSuperAdminApprovalForRepairs' | 'gmailIntegrationStatus' | 'updatedAt'
      >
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
