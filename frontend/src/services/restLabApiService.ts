import type { LabApiService } from './labApiService'
import { apiRequest, apiToken } from './apiClient'
import { INITIAL_MOCK_DATASET } from '../data/mockSeedData'
import type { WorkspaceDataset } from '../types/labContract'

async function dataset(): Promise<WorkspaceDataset> {
  if (!apiToken()) return structuredClone(INITIAL_MOCK_DATASET)
  return apiRequest<WorkspaceDataset>('/workspace')
}

async function mutate(path: string, method = 'POST', body?: unknown): Promise<WorkspaceDataset> {
  await apiRequest(path, { method, body: body === undefined ? undefined : JSON.stringify(body) })
  return dataset()
}

export const restLabApiService: LabApiService = {
  getDataset: dataset,
  resetDemoData: () => mutate('/workspace/reset-demo'),
  runMonitoringCycle: (triggerSource) => mutate('/monitoring/cycles', 'POST', { triggerSource }),
  simulateAbnormalCondition: (preset, _actorName, targetLabId) => mutate(`/monitoring/simulate/${preset}`, 'POST', { targetLabId }),
  registerComputer: ({ actorLabId: _actorLabId, actorName: _actorName, ...payload }) => mutate('/computers', 'POST', payload),
  bulkImportComputers: ({ actorLabId: _actorLabId, actorName: _actorName, computers, labId, ...payload }) => mutate('/computers/import', 'POST', { ...payload, labId, computers: computers.map((row) => ({ ...row, labId })) }),
  createIssue: ({ reportedByName: _reportedByName, reportedByRole: _reportedByRole, ...payload }) => mutate('/issues', 'POST', payload),
  updateIssueStatus: (issueId, status) => mutate(`/issues/${issueId}/status`, 'PATCH', { status }),
  assignIssue: (issueId, assigneeName) => mutate(`/issues/${issueId}/assignment`, 'PATCH', { assigneeName }),
  runRuleDiagnostic: (issueId) => mutate(`/issues/${issueId}/diagnose`),
  updateDiagnosticState: (issueId, nextState) => mutate(`/issues/${issueId}/diagnostic-state`, 'PATCH', { nextState }),
  verifySoftwareIssue: async (issueId) => {
    const result = await apiRequest<{ outcome: 'verified' | 'failed' | 'inconclusive'; summary: string }>(`/issues/${issueId}/verify`, {
      method: 'POST',
      body: JSON.stringify({ outcome: 'verified', evidence: 'Simulated post-remediation check passed.' }),
    })
    return { ...result, dataset: await dataset() }
  },
  decideSoftwareIssue: ({ issueId, decision, decisionNote }) => mutate(`/issues/${issueId}/software-decision`, 'POST', { decision, decisionNote }),
  updatePhysicalInspection: ({ issueId, inspectionStatus, findings }) => mutate(`/issues/${issueId}/physical-inspection`, 'PATCH', { inspectionStatus, findings }),
  updateComputerStatus: (computerId, status) => mutate(`/computers/${computerId}`, 'PATCH', { status }),
  createStaffUser: (payload) => mutate('/users', 'POST', payload),
  syncRegisteredTechnicianUser: async () => dataset(),
  toggleStaffUserStatus: async (userId) => {
    const current = (await dataset()).users.find((user) => user.id === userId)
    if (!current) throw new Error('Staff user not found')
    return mutate(`/users/${userId}`, 'PATCH', { isActive: !current.isActive })
  },
  updateStaffUserRole: async (userId, role) => {
    const current = (await dataset()).users.find((user) => user.id === userId)
    if (!current) throw new Error('Staff user not found')
    const assignedLabId = role === 'Lab Technician' ? current.assignedLabId : undefined
    if (role === 'Lab Technician' && !assignedLabId) throw new Error('Choose a laboratory assignment before changing this user to Lab Technician')
    return mutate(`/users/${userId}`, 'PATCH', { role, assignedLabId })
  },
  updateTechnicianLabAssignment: (userId, assignedLabId) => mutate(`/users/${userId}`, 'PATCH', { assignedLabId }),
  markNotificationRead: (notificationId) => mutate(`/notifications/${notificationId}/read`),
  markNotificationGroupRead: async (notificationIds) => {
    for (const id of notificationIds) await apiRequest(`/notifications/${id}/read`, { method: 'POST' })
    return dataset()
  },
  markAllNotificationsRead: () => mutate('/notifications/read-all'),
  updateSettings: (partial) => mutate('/settings', 'PATCH', partial),
}
