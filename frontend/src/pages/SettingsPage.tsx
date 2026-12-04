import { useState, type FormEvent } from 'react'
import { CheckCircleIcon } from '../components/icons/DashboardIcons'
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
  ErrorBanner,
  LoadingState,
  SimulatedDataBanner,
} from '../components/ui/WorkspaceStateNotice'
import { useLabData } from '../context/useLabData'
import type { ApprovedRole, PrototypeSettings } from '../types/labContract'
import type { RoleId } from '../types/navigation'

interface SettingsPageProps {
  roleId: Exclude<RoleId, 'faculty'>
}

const ROLE_LABELS: Record<Exclude<RoleId, 'faculty'>, ApprovedRole> = {
  'super-admin': 'Super Admin',
  'lab-technician': 'Lab Technician',
}

export function SettingsPage({ roleId }: SettingsPageProps) {
  const {
    dataset,
    isLoading,
    isMutating,
    error,
    refreshDataset,
    updateSettings,
    resetDemoData,
    clearError,
  } = useLabData()

  const roleLabel = ROLE_LABELS[roleId]
  const isSuperAdmin = roleId === 'super-admin'

  const [draft, setDraft] = useState<
    Partial<Omit<PrototypeSettings, 'requireSuperAdminApprovalForRepairs' | 'updatedAt'>>
  >({})
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

  const pollingSeconds =
    draft.simulatedPollingIntervalSeconds ??
    dataset?.settings.simulatedPollingIntervalSeconds ??
    30
  const offlineThreshold =
    draft.offlineAlertThresholdCount ??
    dataset?.settings.offlineAlertThresholdCount ??
    2
  const highSeverityBanner =
    draft.highSeverityBannerEnabled ??
    dataset?.settings.highSeverityBannerEnabled ??
    true
  const compactTables =
    draft.compactTablesByDefault ??
    dataset?.settings.compactTablesByDefault ??
    false

  const handleSave = async (event: FormEvent) => {
    event.preventDefault()
    const ok = await updateSettings(
      isSuperAdmin
        ? {
            simulatedPollingIntervalSeconds: pollingSeconds,
            offlineAlertThresholdCount: offlineThreshold,
            highSeverityBannerEnabled: highSeverityBanner,
            compactTablesByDefault: compactTables,
          }
        : {
            highSeverityBannerEnabled: highSeverityBanner,
            compactTablesByDefault: compactTables,
          },
      roleLabel,
      roleLabel,
    )
    if (ok) {
      setDraft({})
      setSavedNotice('Workspace settings saved to prototype store.')
    }
  }

  const handleReset = async () => {
    await resetDemoData()
    setDraft({})
    setSavedNotice('All demonstration data reset to initial seed state.')
  }

  if (isLoading && !dataset) {
    return (
      <PageContainer>
        <LoadingState label="Loading workspace settings..." />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <SectionHeader
        eyebrow={`${roleLabel} Workspace`}
        title="Settings"
        description={
          isSuperAdmin
            ? 'Configure campus laboratory prototype thresholds, advisory policies, and demo data state.'
            : 'Configure Lab Technician display preferences for issue queues and alerts.'
        }
      />

      <SimulatedDataBanner context="Settings persist locally in prototype mode; authentication, email alerts, and real agent polling are not active." />

      {error ? (
        <ErrorBanner message={error} onRetry={() => void refreshDataset()} onDismiss={clearError} />
      ) : null}

      {savedNotice ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircleIcon className="h-4 w-4 text-emerald-600" />
            <span>{savedNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setSavedNotice(null)}
            className="cursor-pointer hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-[var(--section-gap)]">
        {isSuperAdmin ? (
          <Card>
            <CardHeader>
              <CardTitle>Campus Prototype Thresholds</CardTitle>
              <CardDescription>
                Administrative parameters used by the simulated dashboard views.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="polling-interval" className="block text-xs font-medium text-slate-700">
                  Simulated Refresh Interval (seconds)
                </label>
                <input
                  id="polling-interval"
                  type="number"
                  min={10}
                  max={300}
                  value={pollingSeconds}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      simulatedPollingIntervalSeconds: Number(e.target.value),
                    }))
                  }
                  className="ui-control mt-1 w-full border border-slate-200 bg-white px-3 text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="offline-threshold" className="block text-xs font-medium text-slate-700">
                  Lab Offline Attention Threshold (computers)
                </label>
                <input
                  id="offline-threshold"
                  type="number"
                  min={1}
                  max={20}
                  value={offlineThreshold}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      offlineAlertThresholdCount: Number(e.target.value),
                    }))
                  }
                  className="ui-control mt-1 w-full border border-slate-200 bg-white px-3 text-slate-900"
                />
              </div>

              <div className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
                <span className="font-semibold text-slate-900">
                  Safety Policy (Locked):
                </span>{' '}
                All repair recommendations remain advisory and require Super Admin approval; automated remote repair execution is disabled.
              </div>
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>Display &amp; Alert Preferences</CardTitle>
            <CardDescription>
              Saved preferences for {roleLabel} views. Last updated:{' '}
              {dataset?.settings.updatedAt ?? 'Initial seed'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 text-sm">
              <input
                type="checkbox"
                checked={highSeverityBanner}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    highSeverityBannerEnabled: e.target.checked,
                  }))
                }
                className="mt-0.5 rounded border-slate-300 text-blue-600"
              />
              <span>
                <span className="block font-medium text-slate-900">
                  Highlight high-priority laboratory issues
                </span>
                <span className="block text-xs text-slate-500">
                  Keep high-severity alerts prioritized at the top of dashboard summaries.
                </span>
              </span>
            </label>

            <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 text-sm">
              <input
                type="checkbox"
                checked={compactTables}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    compactTablesByDefault: e.target.checked,
                  }))
                }
                className="mt-0.5 rounded border-slate-300 text-blue-600"
              />
              <span>
                <span className="block font-medium text-slate-900">
                  Prefer compact table density
                </span>
                <span className="block text-xs text-slate-500">
                  Stores preference for dense workstation and audit log tables.
                </span>
              </span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {isSuperAdmin ? (
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => void handleReset()}
                  className="ui-control cursor-pointer border border-rose-200 bg-rose-50 px-3.5 text-[length:var(--font-xs)] font-medium text-rose-700 hover:bg-rose-100"
                >
                  Reset Demo Workspace Data
                </button>
              ) : (
                <span />
              )}

              <button
                type="submit"
                disabled={isMutating}
                className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {isMutating ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </CardContent>
        </Card>
      </form>
    </PageContainer>
  )
}
