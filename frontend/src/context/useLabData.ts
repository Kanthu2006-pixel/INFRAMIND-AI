import { createContext, useContext } from 'react'
import type {
  ApprovedRole,
  ComputerStatus,
  CreateIssuePayload,
  CreateUserPayload,
  IssueStatus,
  PrototypeSettings,
  RepairDecisionPayload,
  SubmitRepairRequestPayload,
  WorkspaceDataset,
} from '../types/labContract'

export interface LabDataContextValue {
  dataset: WorkspaceDataset | null
  isLoading: boolean
  isMutating: boolean
  error: string | null
  refreshDataset: () => Promise<void>
  resetDemoData: () => Promise<void>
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
  updateSettings: (
    partial: Partial<Omit<PrototypeSettings, 'requireSuperAdminApprovalForRepairs' | 'updatedAt'>>,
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
