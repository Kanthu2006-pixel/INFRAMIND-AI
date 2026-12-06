import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ROLE_CONFIGS, buildNavPath } from '../../config/navigation'
import { useLabData } from '../../context/useLabData'
import {
  buildGroupedNotificationFeed,
  formatCategoryLabel,
  formatSourceLabel,
} from '../../services/notificationService'
import type { NavItem, RoleConfig, RoleId } from '../../types/navigation'
import { CalendarIcon } from '../icons/DashboardIcons'
import {
  BellIcon,
  ChevronRightIcon,
  MenuIcon,
  UserCircleIcon,
  XIcon,
} from '../icons/NavIcons'

interface HeaderProps {
  role: RoleConfig
  activeItem: NavItem
  displayName: string
  assignedLabId?: string
  assignedLabCode?: string
  onOpenMobileMenu: () => void
  onSwitchRole: (roleId: RoleId, targetPath: string) => void
}

function formatHeaderDate(date: Date): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date)
  } catch {
    return date.toDateString()
  }
}

export function Header({
  role,
  activeItem,
  displayName,
  assignedLabId,
  assignedLabCode,
  onOpenMobileMenu,
  onSwitchRole,
}: HeaderProps) {
  const navigate = useNavigate()
  const {
    dataset,
    markNotificationRead,
    markNotificationGroupRead,
    markAllNotificationsRead,
  } = useLabData()
  const [today] = useState(() => new Date())
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifFilter, setNotifFilter] = useState<'unread' | 'all' | 'history'>('unread')
  const notifContainerRef = useRef<HTMLDivElement | null>(null)

  const feedItems = useMemo(() => {
    return buildGroupedNotificationFeed(
      dataset?.notifications ?? [],
      dataset?.issues ?? [],
      role.id,
      displayName,
      assignedLabId,
      dataset?.settings.commonIssueGroupWindowMinutes ?? 120,
    )
  }, [
    assignedLabId,
    dataset?.issues,
    dataset?.notifications,
    dataset?.settings.commonIssueGroupWindowMinutes,
    displayName,
    role.id,
  ])

  const unreadCount = useMemo(
    () => feedItems.filter((item) => !item.isRead).length,
    [feedItems],
  )

  const displayedItems = useMemo(() => {
    if (notifFilter === 'unread') {
      return feedItems.filter((item) => !item.isRead)
    }
    if (notifFilter === 'history') {
      return feedItems.filter((item) => item.isRead)
    }
    return feedItems
  }, [feedItems, notifFilter])

  useEffect(() => {
    if (!notifOpen) return
    function handleOutsideClick(event: MouseEvent) {
      if (
        notifContainerRef.current &&
        !notifContainerRef.current.contains(event.target as Node)
      ) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [notifOpen])

  const handleRoleChange = (nextRoleId: RoleId) => {
    const nextRole = ROLE_CONFIGS.find((item) => item.id === nextRoleId)
    if (!nextRole) return

    const matchingSegment = nextRole.navItems.find(
      (item) => item.segment === activeItem.segment,
    )
    const targetPath = matchingSegment
      ? buildNavPath(nextRole, matchingSegment)
      : nextRole.basePath

    setNotifOpen(false)
    onSwitchRole(nextRoleId, targetPath)
  }

  return (
    <header className="sticky top-0 z-20 border-b border-[#E2EAF3] bg-white">
      <div className="ui-container flex min-h-[var(--header-h)] items-center justify-between gap-2 px-[var(--page-pad-x)] py-2 sm:gap-4">
        {/* Left: mobile menu trigger, breadcrumb, and current page title */}
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-[var(--control-h)] w-[var(--control-h)] shrink-0 items-center justify-center rounded-lg border border-[#E2EAF3] bg-white text-[#183153] hover:bg-[#F3F7FC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9EAA] md:hidden"
          >
            <MenuIcon className="h-4 w-4" />
          </button>

          <div className="min-w-0 flex-1">
            <nav
              aria-label="Breadcrumb"
              className="hidden items-center gap-1 text-[length:var(--font-xs)] text-[#64748B] sm:flex"
            >
              <span className="hidden whitespace-nowrap font-medium text-[#123F68] lg:inline">
                INFRAMIND AI
              </span>
              <ChevronRightIcon className="hidden h-3.5 w-3.5 shrink-0 text-[#64748B] lg:inline" />
              <span className="truncate whitespace-nowrap font-medium text-[#183153]">
                {role.label}
              </span>
              <ChevronRightIcon className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
              <span className="truncate whitespace-nowrap text-[#64748B]">
                {activeItem.label}
              </span>
            </nav>
            <h1 className="truncate text-[length:var(--font-lg)] font-semibold leading-snug tracking-tight text-[#183153]">
              {activeItem.label}
            </h1>
          </div>
        </div>

        {/* Right: compact date, role login selector, notifications center, profile */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <span className="hidden h-[var(--control-h)] items-center gap-1.5 rounded-lg border border-[#E2EAF3] bg-[#F3F7FC] px-2.5 text-[length:var(--font-xs)] font-medium text-[#183153] lg:inline-flex">
            <CalendarIcon className="h-3.5 w-3.5 text-[#0D9EAA]" />
            <span>{formatHeaderDate(today)}</span>
          </span>

          <div className="flex min-h-[var(--control-h-sm)] items-center gap-1.5 rounded-lg border border-[#E2EAF3] bg-[#F3F7FC] px-2 py-1 sm:min-h-[var(--control-h)] sm:px-2.5">
            <label
              htmlFor="prototype-role-select"
              className="hidden whitespace-nowrap text-[length:var(--font-xs)] font-medium text-[#64748B] xl:inline"
              title="Prototype convenience only; does not enforce server-side access control"
            >
              Role
            </label>
            <select
              id="prototype-role-select"
              aria-label="Switch role (sign-in required)"
              title="Switching roles signs out and requires login"
              value={role.id}
              onChange={(event) => handleRoleChange(event.target.value as RoleId)}
              className="max-w-[7.25rem] cursor-pointer truncate bg-transparent text-[length:var(--font-xs)] font-semibold text-[#183153] focus:outline-none sm:max-w-none"
            >
              {ROLE_CONFIGS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          {/* Notification Center with Common-Issue Grouping */}
          <div className="relative" ref={notifContainerRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label={`Notifications (${unreadCount} unread)`}
              aria-expanded={notifOpen}
              title={`In-app notifications (${unreadCount} unread)`}
              className="relative inline-flex h-[var(--control-h-sm)] w-[var(--control-h-sm)] cursor-pointer items-center justify-center rounded-lg border border-[#E2EAF3] bg-white text-[#183153] hover:bg-[#F3F7FC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9EAA] sm:h-[var(--control-h)] sm:w-[var(--control-h)]"
            >
              <BellIcon className="h-4 w-4" />
              {unreadCount > 0 ? (
                <span
                  data-testid="unread-notification-count"
                  className="absolute -right-1 -top-1 inline-flex min-w-[1.1rem] items-center justify-center rounded-full bg-[#DC4545] px-1 text-[10px] font-bold leading-4 text-white"
                >
                  {unreadCount}
                </span>
              ) : null}
            </button>

            {notifOpen ? (
              <div
                role="dialog"
                aria-label="In-app Notifications"
                className="fixed inset-x-3 top-14 z-50 rounded-xl border border-[#E2EAF3] bg-white shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[27rem]"
              >
                <div className="flex items-center justify-between border-b border-[#E2EAF3] px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold text-[#183153]">
                      Notifications ({feedItems.length})
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      {role.id === 'lab-technician' && assignedLabCode
                        ? `Routed exclusively for ${assignedLabCode}`
                        : `${role.label} inbox · ${unreadCount} unread`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 ? (
                      <button
                        type="button"
                        onClick={() =>
                          void markAllNotificationsRead(role.id, displayName, assignedLabId)
                        }
                        className="cursor-pointer text-[11px] font-semibold text-[#0D9EAA] hover:text-[#0A848F]"
                      >
                        Mark all read
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      aria-label="Close notifications"
                      className="rounded p-1 text-[#64748B] hover:bg-[#F3F7FC] hover:text-[#183153]"
                    >
                      <XIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Filter tabs */}
                <div className="flex gap-1 border-b border-[#E2EAF3] bg-[#F8FBFF] px-3 py-1.5 text-[11px] font-medium">
                  {(
                    [
                      { id: 'unread', label: `Unread (${unreadCount})` },
                      { id: 'all', label: `All (${feedItems.length})` },
                      {
                        id: 'history',
                        label: `History (${feedItems.length - unreadCount})`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setNotifFilter(tab.id)}
                      className={`cursor-pointer rounded-md px-2.5 py-1 ${
                        notifFilter === tab.id
                          ? 'bg-[#0D9EAA] text-white'
                          : 'text-[#64748B] hover:text-[#183153]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Notification list (grouped common issues + standalone alerts) */}
                <div className="max-h-[26rem] divide-y divide-[#E2EAF3] overflow-y-auto">
                  {displayedItems.length === 0 ? (
                    <div className="px-4 py-8 text-center text-xs text-[#64748B]">
                      No {notifFilter === 'unread' ? 'unread ' : ''}notifications for this view.
                    </div>
                  ) : (
                    displayedItems.map((item) => {
                      if (item.type === 'grouped') {
                        return (
                          <div
                            key={item.groupKey}
                            data-grouped-notification="true"
                            className={`space-y-2 px-4 py-3 text-xs ${
                              item.isRead ? 'bg-white' : 'bg-[#E6F7F8]/40'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`inline-block h-2 w-2 rounded-full ${
                                    item.isRead ? 'bg-slate-300' : 'bg-[#0D9EAA]'
                                  }`}
                                />
                                <span className="rounded bg-[#123F68] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                  Grouped · {item.affectedCount} Computers
                                </span>
                                <span className="rounded bg-[#E6F7F8] px-1.5 py-0.5 text-[10px] font-semibold text-[#123F68]">
                                  {formatCategoryLabel(item.issueCategory)}
                                </span>
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium capitalize text-[#64748B]">
                                  {item.priority}
                                </span>
                              </div>
                            </div>

                            <p className="font-bold text-[#123F68]">{item.headline}</p>
                            <p className="font-medium text-[#183153]">
                              {item.commonProblemDescription}
                            </p>
                            <p className="text-[11px] text-[#64748B]">
                              <strong className="text-[#183153]">Lab:</strong> {item.labName} ·{' '}
                              <strong className="text-[#183153]">Window:</strong>{' '}
                              {item.earliestReportedAt} – {item.latestReportedAt}
                            </p>

                            <div className="rounded-md border border-[#E2EAF3] bg-white p-2 text-[11px] space-y-1">
                              <p className="text-[#183153]">
                                <strong>Affected Computers ({item.affectedCount}):</strong>{' '}
                                <span className="font-mono text-[#123F68]">
                                  {item.affectedComputers.map((c) => c.computerId).join(', ')}
                                </span>
                              </p>
                              <p className="text-[#64748B]">
                                <strong>Diagnostic Findings:</strong> {item.commonDiagnosticFindings}
                              </p>
                              <p className="text-[#64748B]">
                                <strong>Suggested Solution:</strong> {item.suggestedSolution}
                              </p>
                              <p
                                className={`font-medium ${
                                  item.hasMixedStatuses ? 'text-[#B45309]' : 'text-[#123F68]'
                                }`}
                              >
                                <strong>
                                  {item.issueCategory === 'software'
                                    ? 'Approval Statuses:'
                                    : 'Inspection Statuses:'}
                                </strong>{' '}
                                {item.approvalOrStatusSummary}
                              </p>
                            </div>

                            <div className="flex items-center justify-between pt-0.5">
                              <button
                                type="button"
                                onClick={() => {
                                  void markNotificationGroupRead(item.notificationIds)
                                  setNotifOpen(false)
                                  navigate(
                                    `${role.basePath}/issue-solution?groupedIds=${encodeURIComponent(item.issueIds.join(','))}`,
                                  )
                                }}
                                className="cursor-pointer rounded bg-[#0D9EAA] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0A848F]"
                              >
                                View Grouped Issues ({item.affectedCount}) →
                              </button>
                              {!item.isRead ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void markNotificationGroupRead(item.notificationIds)
                                  }
                                  className="cursor-pointer text-[11px] text-[#64748B] hover:text-[#183153]"
                                >
                                  Mark read
                                </button>
                              ) : null}
                            </div>
                          </div>
                        )
                      }

                      const note = item.notification
                      return (
                        <div
                          key={note.id}
                          className={`space-y-1.5 px-4 py-3 text-xs ${
                            item.isRead ? 'bg-white' : 'bg-[#F3F7FC]/75'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-block h-2 w-2 rounded-full ${
                                  item.isRead ? 'bg-slate-300' : 'bg-[#0D9EAA]'
                                }`}
                              />
                              <span className="font-mono font-semibold text-[#123F68]">
                                {note.computerId}
                              </span>
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                  note.issueSource === 'AI_DETECTED'
                                    ? 'bg-[#0D9EAA] text-white'
                                    : 'bg-slate-200 text-[#183153]'
                                }`}
                              >
                                {formatSourceLabel(note.issueSource)}
                              </span>
                              <span className="rounded bg-[#E6F7F8] px-1.5 py-0.5 text-[10px] font-semibold text-[#123F68]">
                                {formatCategoryLabel(note.issueCategory)}
                              </span>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium capitalize text-[#64748B]">
                                {note.priority}
                              </span>
                            </div>
                            <span className="shrink-0 text-[10px] text-[#64748B]">
                              {note.createdAt}
                            </span>
                          </div>

                          <p className="font-semibold text-[#183153]">{note.problemSummary}</p>
                          <p className="text-[11px] text-[#64748B]">
                            Host: <span className="font-mono">{note.computerHostname}</span> ·{' '}
                            {note.labName}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            Reporter: {note.reporterName} ({note.reporterRole}) · Reported{' '}
                            {note.reportedAt}
                          </p>

                          {note.kind === 'ai_diagnosis' ? (
                            <div className="rounded-md border border-[#E2EAF3] bg-white p-2 text-[11px] text-[#183153]">
                              <p>
                                <strong>AI State (Sim.):</strong> {note.diagnosticState}
                              </p>
                              {note.diagnosticResult ? (
                                <p className="mt-0.5">{note.diagnosticResult}</p>
                              ) : null}
                              {note.suggestedCause ? (
                                <p className="mt-0.5 text-[#64748B]">
                                  <strong>Cause:</strong> {note.suggestedCause}
                                </p>
                              ) : null}
                              {note.suggestedSolution ? (
                                <p className="mt-0.5 text-[#64748B]">
                                  <strong>Suggestion:</strong> {note.suggestedSolution}
                                </p>
                              ) : null}
                            </div>
                          ) : null}

                          {note.workflowSummary ? (
                            <p className="text-[11px] font-medium text-[#123F68]">
                              {note.workflowSummary}
                            </p>
                          ) : null}

                          {note.decidedByLabel ? (
                            <p className="text-[11px] font-medium text-[#16A36A]">
                              Updated ({note.softwareApprovalStatus ?? note.physicalInspectionStatus}) by{' '}
                              {note.decidedByLabel}
                            </p>
                          ) : null}

                          <div className="flex items-center justify-between pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                void markNotificationRead(note.id)
                                setNotifOpen(false)
                                navigate(
                                  `${role.basePath}/issue-solution?issueId=${encodeURIComponent(note.issueId)}`,
                                )
                              }}
                              className="cursor-pointer text-[11px] font-semibold text-[#0D9EAA] hover:text-[#0A848F]"
                            >
                              Open related issue →
                            </button>
                            {!item.isRead ? (
                              <button
                                type="button"
                                onClick={() => void markNotificationRead(note.id)}
                                className="cursor-pointer text-[11px] text-[#64748B] hover:text-[#183153]"
                              >
                                Mark read
                              </button>
                            ) : null}
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>

                <div className="border-t border-[#E2EAF3] bg-[#F8FBFF] px-4 py-2 text-[10px] text-[#64748B]">
                  In-app routing active · Grouping window:{' '}
                  {dataset?.settings.commonIssueGroupWindowMinutes ?? 120}m · Email: {dataset?.settings.gmailIntegrationStatus === 'configured' ? 'SMTP configured' : 'disabled'}.
                </div>
              </div>
            ) : null}
          </div>

          <div
            className="hidden h-[var(--control-h)] items-center gap-2 rounded-lg border border-[#E2EAF3] bg-white px-2.5 text-[#183153] sm:flex"
            title={
              assignedLabCode
                ? `${displayName} · ${role.label} · Assigned: ${assignedLabCode}`
                : `${displayName} · ${role.label} (Prototype Session)`
            }
          >
            <UserCircleIcon className="h-4 w-4 shrink-0 text-[#0D9EAA]" />
            <span className="max-w-[9.5rem] truncate whitespace-nowrap text-[length:var(--font-xs)] font-medium">
              {displayName}
              {assignedLabCode ? ` · ${assignedLabCode}` : ''}
            </span>
          </div>
        </div>
      </div>
    </header>
  )
}
