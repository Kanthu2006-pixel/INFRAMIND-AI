import { NavIcon } from '../components/icons/NavIcons'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/Card'
import { PageContainer } from '../components/ui/PageContainer'
import { SectionHeader } from '../components/ui/SectionHeader'
import type { NavItem, RoleConfig } from '../types/navigation'

interface ShellSectionPageProps {
  role: RoleConfig
  item: NavItem
}

export function ShellSectionPage({ role, item }: ShellSectionPageProps) {
  return (
    <PageContainer>
      <SectionHeader
        eyebrow={`${role.label} Workspace`}
        title={item.label}
        description={item.description}
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
            <NavIcon name={item.icon} className="h-3.5 w-3.5" />
            <span>Application Shell</span>
          </span>
        }
      />

      {/* Primary reusable content card */}
      <Card>
        <CardHeader>
          <CardTitle>Section Container — {item.label}</CardTitle>
          <CardDescription>
            Shared layout region for the {role.label} {item.label.toLowerCase()} view.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="max-w-3xl text-sm leading-6 text-slate-600">
            This view establishes the shared navigation, header, and responsive content
            container for <span className="font-medium text-slate-900">{role.label}</span>.
            Detailed {item.label.toLowerCase()} workflows, laboratory telemetry, and backend
            data integration are scheduled for later owner-approved phases.
          </p>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">
            <span className="font-semibold text-slate-800">Prototype notice:</span> Role
            switching and direct role URLs are provided for prototype navigation only and
            do not enforce authentication or access control.
          </div>
        </CardContent>
      </Card>

      {/* Responsive multi-column structural cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Role Scope &amp; Navigation</CardTitle>
            <CardDescription>
              Approved navigation modules visible to {role.label}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-slate-100">
              {role.navItems.map((navItem) => {
                const isCurrent = navItem.id === item.id
                return (
                  <li
                    key={navItem.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                          isCurrent
                            ? 'bg-blue-50 text-blue-600'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        <NavIcon name={navItem.icon} className="h-3.5 w-3.5" />
                      </span>
                      <span
                        className={`truncate text-sm ${
                          isCurrent ? 'font-semibold text-slate-900' : 'text-slate-700'
                        }`}
                      >
                        {navItem.label}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${
                        isCurrent
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {isCurrent ? 'Active' : 'Available'}
                    </span>
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Workspace Readiness</CardTitle>
            <CardDescription>
              Current foundation state for this module.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="divide-y divide-slate-100 text-sm">
              <div className="flex items-center justify-between gap-4 py-2.5 first:pt-0">
                <dt className="text-slate-600">Shared shell &amp; navigation</dt>
                <dd className="font-medium text-emerald-700">Ready</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-slate-600">Detailed UI workflows</dt>
                <dd className="text-slate-500">Pending owner approval</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-slate-600">Backend &amp; monitoring data</dt>
                <dd className="text-slate-500">Not connected</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5 last:pb-0">
                <dt className="text-slate-600">Authentication &amp; RBAC</dt>
                <dd className="text-slate-500">Planned (later phase)</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  )
}
