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
import type { PrototypeSettings } from '../types/labContract'

export function SettingsPage() {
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

  const [draft, setDraft] = useState<
    Partial<Omit<PrototypeSettings, 'gmailIntegrationStatus' | 'updatedAt'>>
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
  const groupWindowMinutes =
    draft.commonIssueGroupWindowMinutes ??
    dataset?.settings.commonIssueGroupWindowMinutes ??
    120
  const cpuThreshold =
    draft.detectionThresholds?.cpuHighThresholdPercent ??
    dataset?.settings.detectionThresholds.cpuHighThresholdPercent ??
    85
  const ramThreshold =
    draft.detectionThresholds?.ramCriticalThresholdPercent ??
    dataset?.settings.detectionThresholds.ramCriticalThresholdPercent ??
    85
  const diskThreshold =
    draft.detectionThresholds?.diskCriticalThresholdPercent ??
    dataset?.settings.detectionThresholds.diskCriticalThresholdPercent ??
    85
  const appFailureThreshold =
    draft.detectionThresholds?.appFailureCountThreshold ??
    dataset?.settings.detectionThresholds.appFailureCountThreshold ??
    3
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
      {
        simulatedPollingIntervalSeconds: pollingSeconds,
        offlineAlertThresholdCount: offlineThreshold,
        commonIssueGroupWindowMinutes: groupWindowMinutes,
        detectionThresholds: {
          cpuHighThresholdPercent: cpuThreshold,
          ramCriticalThresholdPercent: ramThreshold,
          diskCriticalThresholdPercent: diskThreshold,
          appFailureCountThreshold: appFailureThreshold,
        },
        highSeverityBannerEnabled: highSeverityBanner,
        compactTablesByDefault: compactTables,
      },
      'Super Admin',
      'A. Sharma',
    )
    if (ok) {
      setDraft({})
      setSavedNotice('INFRAMIND AI workspace settings saved to prototype store.')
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
        <LoadingState label="Loading INFRAMIND AI administrative settings..." />
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <SectionHeader
        eyebrow="INFRAMIND AI · Super Admin"
        title="Settings"
        description="Configure campus laboratory prototype thresholds, advisory policies, and demo data state."
      />

      <SimulatedDataBanner context="Administrative settings persist locally in prototype mode; email alerts and live agent polling are not active." />

      {error ? (
        <ErrorBanner
          message={error}
          onRetry={() => void refreshDataset()}
          onDismiss={clearError}
        />
      ) : null}

      {savedNotice ? (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#16A36A]/30 bg-[#16A36A]/10 px-4 py-3 text-xs font-medium text-[#16A36A]">
          <div className="flex items-center gap-2">
            <CheckCircleIcon className="h-4 w-4" />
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

      <form
        onSubmit={(e) => void handleSave(e)}
        className="flex flex-col gap-[var(--section-gap)]"
      >
        <Card>
          <CardHeader>
            <CardTitle>Campus Prototype Thresholds</CardTitle>
            <CardDescription>
              Administrative parameters used by the simulated dashboard views.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="polling-interval"
                className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
              >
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
                className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="offline-threshold"
                className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
              >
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
                className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="group-window"
                className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
              >
                Common Issue Grouping Window (minutes)
              </label>
              <input
                id="group-window"
                type="number"
                min={5}
                max={1440}
                value={groupWindowMinutes}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    commonIssueGroupWindowMinutes: Number(e.target.value),
                  }))
                }
                className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="ram-threshold"
                className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
              >
                AI Detection: Critical RAM Threshold (%)
              </label>
              <input
                id="ram-threshold"
                type="number"
                min={50}
                max={99}
                value={ramThreshold}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    detectionThresholds: {
                      cpuHighThresholdPercent: cpuThreshold,
                      ramCriticalThresholdPercent: Number(e.target.value),
                      diskCriticalThresholdPercent: diskThreshold,
                      appFailureCountThreshold: appFailureThreshold,
                    },
                  }))
                }
                className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="disk-threshold"
                className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
              >
                AI Detection: Critical Disk Threshold (%)
              </label>
              <input
                id="disk-threshold"
                type="number"
                min={50}
                max={99}
                value={diskThreshold}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    detectionThresholds: {
                      cpuHighThresholdPercent: cpuThreshold,
                      ramCriticalThresholdPercent: ramThreshold,
                      diskCriticalThresholdPercent: Number(e.target.value),
                      appFailureCountThreshold: appFailureThreshold,
                    },
                  }))
                }
                className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="cpu-threshold"
                className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
              >
                AI Detection: High CPU Threshold (%)
              </label>
              <input
                id="cpu-threshold"
                type="number"
                min={50}
                max={99}
                value={cpuThreshold}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    detectionThresholds: {
                      cpuHighThresholdPercent: Number(e.target.value),
                      ramCriticalThresholdPercent: ramThreshold,
                      diskCriticalThresholdPercent: diskThreshold,
                      appFailureCountThreshold: appFailureThreshold,
                    },
                  }))
                }
                className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="app-fail-threshold"
                className="block text-[length:var(--font-xs)] font-medium text-[#183153]"
              >
                AI Detection: Repeated App Failure Count
              </label>
              <input
                id="app-fail-threshold"
                type="number"
                min={2}
                max={20}
                value={appFailureThreshold}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    detectionThresholds: {
                      cpuHighThresholdPercent: cpuThreshold,
                      ramCriticalThresholdPercent: ramThreshold,
                      diskCriticalThresholdPercent: diskThreshold,
                      appFailureCountThreshold: Number(e.target.value),
                    },
                  }))
                }
                className="ui-control mt-1 w-full border border-[#E2EAF3] bg-white px-3 text-[#183153] focus:border-[#0D9EAA] focus:outline-none"
              />
            </div>

            <div className="rounded-lg border border-[#E2EAF3] bg-[#F3F7FC] px-4 py-3 text-[length:var(--font-xs)] text-[#64748B] sm:col-span-2">
              <span className="font-semibold text-[#183153]">
                Approval &amp; Safety Policy (Locked):
              </span>{' '}
              Software Issues allow direct single-role Approve / Reject by Super Admin, Lab Technician, or Faculty. Hardware Issues follow a notification and technician physical-inspection workflow with no approval buttons or remote execution.
            </div>

            <div className="rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-4 py-3 text-[length:var(--font-xs)] text-[#183153] sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">
                  Gmail Notification Delivery
                </span>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309] ring-1 ring-inset ring-[#F59E0B]/30">
                  {dataset?.settings.gmailIntegrationStatus === 'configured' ? 'SMTP Configured' : 'Disabled · SMTP Credentials Missing'}
                </span>
              </div>
              <p className="mt-1 text-[#64748B]">
                In-app laboratory-based notifications remain active independently. A server-side SMTP adapter is available, but outbound email stays disabled until SMTP host, sender, username, and password are configured in the backend environment. Credentials are never stored in the frontend.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Display &amp; Alert Preferences</CardTitle>
            <CardDescription>
              Saved preferences for Super Admin views. Last updated:{' '}
              {dataset?.settings.updatedAt ?? 'Initial seed'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <label className="flex items-start gap-3 rounded-lg border border-[#E2EAF3] p-3 text-sm">
              <input
                type="checkbox"
                checked={highSeverityBanner}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    highSeverityBannerEnabled: e.target.checked,
                  }))
                }
                className="mt-0.5 rounded border-[#E2EAF3] text-[#0D9EAA]"
              />
              <span>
                <span className="block font-medium text-[#183153]">
                  Highlight high-priority laboratory issues
                </span>
                <span className="block text-xs text-[#64748B]">
                  Keep high-severity alerts prioritized at the top of dashboard summaries.
                </span>
              </span>
            </label>

            <label className="flex items-start gap-3 rounded-lg border border-[#E2EAF3] p-3 text-sm">
              <input
                type="checkbox"
                checked={compactTables}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    compactTablesByDefault: e.target.checked,
                  }))
                }
                className="mt-0.5 rounded border-[#E2EAF3] text-[#0D9EAA]"
              />
              <span>
                <span className="block font-medium text-[#183153]">
                  Prefer compact table density
                </span>
                <span className="block text-xs text-[#64748B]">
                  Stores preference for dense workstation and audit log tables.
                </span>
              </span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                disabled={isMutating}
                onClick={() => void handleReset()}
                className="ui-control cursor-pointer border border-[#DC4545]/30 bg-[#DC4545]/8 px-3.5 text-[length:var(--font-xs)] font-medium text-[#DC4545] hover:bg-[#DC4545]/15"
              >
                Reset Demo Workspace Data
              </button>

              <button
                type="submit"
                disabled={isMutating}
                className="ui-control cursor-pointer bg-[#0D9EAA] px-4 text-[length:var(--font-xs)] font-semibold text-white hover:bg-[#0A848F] disabled:opacity-60"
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
