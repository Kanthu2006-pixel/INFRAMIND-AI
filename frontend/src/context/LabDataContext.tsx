import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { getSeededMockSnapshot, mockLabApiService } from '../services/labApiService'
import type { WorkspaceDataset } from '../types/labContract'
import { LabDataContext, type LabDataContextValue } from './useLabData'

export function LabDataProvider({ children }: { children: ReactNode }) {
  const [dataset, setDataset] = useState<WorkspaceDataset | null>(() =>
    getSeededMockSnapshot(),
  )
  const [isLoading, setIsLoading] = useState(false)
  const [isMutating, setIsMutating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refreshDataset = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const next = await mockLabApiService.getDataset()
      setDataset(next)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load lab workspace data.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let isMounted = true
    mockLabApiService
      .getDataset()
      .then((next) => {
        if (!isMounted) return
        setDataset(next)
        setIsLoading(false)
      })
      .catch((err) => {
        if (!isMounted) return
        setError(err instanceof Error ? err.message : 'Unable to load lab workspace data.')
        setIsLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [])

  const runMutation = useCallback(
    async (operation: () => Promise<WorkspaceDataset>): Promise<boolean> => {
      setIsMutating(true)
      setError(null)
      try {
        const next = await operation()
        setDataset(next)
        return true
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Operation failed.')
        return false
      } finally {
        setIsMutating(false)
      }
    },
    [],
  )

  const value: LabDataContextValue = {
    dataset,
    isLoading,
    isMutating,
    error,
    refreshDataset,
    resetDemoData: async () => {
      await runMutation(() => mockLabApiService.resetDemoData())
    },
    runMonitoringCycle: (triggerSource, actorName) =>
      runMutation(() =>
        mockLabApiService.runMonitoringCycle(triggerSource, actorName),
      ),
    simulateAbnormalCondition: (preset, actorName, targetLabId) =>
      runMutation(() =>
        mockLabApiService.simulateAbnormalCondition(preset, actorName, targetLabId),
      ),
    registerComputer: (payload) =>
      runMutation(() => mockLabApiService.registerComputer(payload)),
    bulkImportComputers: (payload) =>
      runMutation(() => mockLabApiService.bulkImportComputers(payload)),
    createIssue: (payload) =>
      runMutation(() => mockLabApiService.createIssue(payload)),
    updateIssueStatus: (issueId, status, actorRole, actorName) =>
      runMutation(() =>
        mockLabApiService.updateIssueStatus(issueId, status, actorRole, actorName),
      ),
    assignIssue: (issueId, assigneeName, actorRole, actorName) =>
      runMutation(() =>
        mockLabApiService.assignIssue(issueId, assigneeName, actorRole, actorName),
      ),
    runRuleDiagnostic: (issueId, actorRole, actorName, requestedState) =>
      runMutation(() =>
        mockLabApiService.runRuleDiagnostic(issueId, actorRole, actorName, requestedState),
      ),
    updateDiagnosticState: (issueId, nextState, actorRole, actorName) =>
      runMutation(() =>
        mockLabApiService.updateDiagnosticState(issueId, nextState, actorRole, actorName),
      ),
    decideSoftwareIssue: (payload) =>
      runMutation(() => mockLabApiService.decideSoftwareIssue(payload)),
    updatePhysicalInspection: (payload) =>
      runMutation(() => mockLabApiService.updatePhysicalInspection(payload)),
    updateComputerStatus: (computerId, status, actorRole, actorName) =>
      runMutation(() =>
        mockLabApiService.updateComputerStatus(computerId, status, actorRole, actorName),
      ),
    createStaffUser: (payload, actorRole, actorName) =>
      runMutation(() =>
        mockLabApiService.createStaffUser(payload, actorRole, actorName),
      ),
    syncRegisteredTechnicianUser: (input) =>
      runMutation(() => mockLabApiService.syncRegisteredTechnicianUser(input)),
    toggleStaffUserStatus: (userId, actorRole, actorName) =>
      runMutation(() =>
        mockLabApiService.toggleStaffUserStatus(userId, actorRole, actorName),
      ),
    updateStaffUserRole: (userId, role, actorRole, actorName) =>
      runMutation(() =>
        mockLabApiService.updateStaffUserRole(userId, role, actorRole, actorName),
      ),
    updateTechnicianLabAssignment: (userId, assignedLabId, actorRole, actorName) =>
      runMutation(() =>
        mockLabApiService.updateTechnicianLabAssignment(
          userId,
          assignedLabId,
          actorRole,
          actorName,
        ),
      ),
    markNotificationRead: (notificationId) =>
      runMutation(() => mockLabApiService.markNotificationRead(notificationId)),
    markNotificationGroupRead: (notificationIds) =>
      runMutation(() =>
        mockLabApiService.markNotificationGroupRead(notificationIds),
      ),
    markAllNotificationsRead: (roleId, displayName, assignedLabId) =>
      runMutation(() =>
        mockLabApiService.markAllNotificationsRead(roleId, displayName, assignedLabId),
      ),
    updateSettings: (partial, actorRole, actorName) =>
      runMutation(() =>
        mockLabApiService.updateSettings(partial, actorRole, actorName),
      ),
    clearError: () => setError(null),
  }

  return <LabDataContext.Provider value={value}>{children}</LabDataContext.Provider>
}
