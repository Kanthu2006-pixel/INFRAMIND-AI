import { useCallback, useEffect, useState, type ReactNode } from "react";
import { getSeededMockSnapshot } from "../services/labApiService";
import { restLabApiService } from "../services/restLabApiService";
import { useAuth } from "./useAuth";
import type { WorkspaceDataset } from "../types/labContract";
import { LabDataContext, type LabDataContextValue } from "./useLabData";

export function LabDataProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const [dataset, setDataset] = useState<WorkspaceDataset | null>(() =>
    getSeededMockSnapshot(),
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshDataset = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const next = await restLabApiService.getDataset();
      setDataset(next);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load lab workspace data.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    restLabApiService
      .getDataset()
      .then((next) => {
        if (!isMounted) return;
        setDataset(next);
        setIsLoading(false);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load lab workspace data.",
        );
        setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [session?.signedInAt]);

  const runMutation = useCallback(
    async (operation: () => Promise<WorkspaceDataset>): Promise<boolean> => {
      setIsMutating(true);
      setError(null);
      try {
        const next = await operation();
        setDataset(next);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Operation failed.");
        return false;
      } finally {
        setIsMutating(false);
      }
    },
    [],
  );

  const value: LabDataContextValue = {
    dataset,
    isLoading,
    isMutating,
    error,
    refreshDataset,
    resetDemoData: async () => {
      await runMutation(() => restLabApiService.resetDemoData());
    },
    runMonitoringCycle: (triggerSource, actorName) =>
      runMutation(() =>
        restLabApiService.runMonitoringCycle(triggerSource, actorName),
      ),
    simulateAbnormalCondition: (preset, actorName, targetLabId) =>
      runMutation(() =>
        restLabApiService.simulateAbnormalCondition(
          preset,
          actorName,
          targetLabId,
        ),
      ),
    registerComputer: (payload) =>
      runMutation(() => restLabApiService.registerComputer(payload)),
    bulkImportComputers: (payload) =>
      runMutation(() => restLabApiService.bulkImportComputers(payload)),
    createIssue: (payload) =>
      runMutation(() => restLabApiService.createIssue(payload)),
    updateIssueStatus: (issueId, status, actorRole, actorName) =>
      runMutation(() =>
        restLabApiService.updateIssueStatus(
          issueId,
          status,
          actorRole,
          actorName,
        ),
      ),
    assignIssue: (issueId, assigneeName, actorRole, actorName) =>
      runMutation(() =>
        restLabApiService.assignIssue(
          issueId,
          assigneeName,
          actorRole,
          actorName,
        ),
      ),
    runRuleDiagnostic: (issueId, actorRole, actorName, requestedState) =>
      runMutation(() =>
        restLabApiService.runRuleDiagnostic(
          issueId,
          actorRole,
          actorName,
          requestedState,
        ),
      ),
    updateDiagnosticState: (issueId, nextState, actorRole, actorName) =>
      runMutation(() =>
        restLabApiService.updateDiagnosticState(
          issueId,
          nextState,
          actorRole,
          actorName,
        ),
      ),
    verifySoftwareIssue: async (issueId, actorRole, actorName) => {
      setIsMutating(true)
      setError(null)
      try {
        const result = await restLabApiService.verifySoftwareIssue(issueId, actorRole, actorName)
        setDataset(result.dataset)
        return { ok: result.outcome === 'verified', outcome: result.outcome, summary: result.summary }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Verification request failed.'
        setError(message)
        return { ok: false, summary: message }
      } finally {
        setIsMutating(false)
      }
    },
    decideSoftwareIssue: (payload) =>
      runMutation(() => restLabApiService.decideSoftwareIssue(payload)),
    updatePhysicalInspection: (payload) =>
      runMutation(() => restLabApiService.updatePhysicalInspection(payload)),
    updateComputerStatus: (computerId, status, actorRole, actorName) =>
      runMutation(() =>
        restLabApiService.updateComputerStatus(
          computerId,
          status,
          actorRole,
          actorName,
        ),
      ),
    createStaffUser: (payload, actorRole, actorName) =>
      runMutation(() =>
        restLabApiService.createStaffUser(payload, actorRole, actorName),
      ),
    syncRegisteredTechnicianUser: (input) =>
      runMutation(() => restLabApiService.syncRegisteredTechnicianUser(input)),
    toggleStaffUserStatus: (userId, actorRole, actorName) =>
      runMutation(() =>
        restLabApiService.toggleStaffUserStatus(userId, actorRole, actorName),
      ),
    updateStaffUserRole: (userId, role, actorRole, actorName) =>
      runMutation(() =>
        restLabApiService.updateStaffUserRole(
          userId,
          role,
          actorRole,
          actorName,
        ),
      ),
    updateTechnicianLabAssignment: (
      userId,
      assignedLabId,
      actorRole,
      actorName,
    ) =>
      runMutation(() =>
        restLabApiService.updateTechnicianLabAssignment(
          userId,
          assignedLabId,
          actorRole,
          actorName,
        ),
      ),
    markNotificationRead: (notificationId) =>
      runMutation(() => restLabApiService.markNotificationRead(notificationId)),
    markNotificationGroupRead: (notificationIds) =>
      runMutation(() =>
        restLabApiService.markNotificationGroupRead(notificationIds),
      ),
    markAllNotificationsRead: (roleId, displayName, assignedLabId) =>
      runMutation(() =>
        restLabApiService.markAllNotificationsRead(
          roleId,
          displayName,
          assignedLabId,
        ),
      ),
    updateSettings: (partial, actorRole, actorName) =>
      runMutation(() =>
        restLabApiService.updateSettings(partial, actorRole, actorName),
      ),
    clearError: () => setError(null),
  };

  return (
    <LabDataContext.Provider value={value}>{children}</LabDataContext.Provider>
  );
}
