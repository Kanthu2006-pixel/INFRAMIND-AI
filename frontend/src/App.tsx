import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'

const roles = [
  { path: '/super-admin', label: 'Super Admin' },
  { path: '/lab-technician', label: 'Lab Technician' },
  { path: '/faculty', label: 'Faculty' },
]

function DashboardPlaceholder() {
  const location = useLocation()
  const role = roles.find((item) => item.path === location.pathname)

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <p className="text-sm font-medium text-blue-700">{role?.label} workspace</p>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">Dashboard placeholder</h2>
      <p className="mt-3 max-w-xl leading-7 text-slate-600">
        This space is ready for the {role?.label.toLowerCase()} dashboard. Lab monitoring and troubleshooting tools will be added in a later phase.
      </p>
    </section>
  )
}

function AppLayout() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
      <aside className="border-b border-slate-200 bg-white px-5 py-5 md:min-h-screen md:w-64 md:border-b-0 md:border-r md:px-6">
        <NavLink to="/super-admin" className="text-lg font-semibold tracking-tight">Campus-Lab-AI</NavLink>
        <p className="mt-1 text-sm text-slate-500">Campus lab monitoring</p>
        <nav aria-label="Role navigation" className="mt-6 flex gap-2 overflow-x-auto md:flex-col">
          {roles.map((role) => (
            <NavLink key={role.path} to={role.path} className={({ isActive }) => `whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}>
              {role.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="border-b border-slate-200 bg-white px-5 py-4 sm:px-8">
          <p className="text-sm text-slate-500">Welcome to Campus-Lab-AI</p>
        </header>
        <main className="mx-auto w-full max-w-5xl p-5 sm:p-8">
          <Routes>
            <Route path="/" element={<Navigate to="/super-admin" replace />} />
            {roles.map((role) => <Route key={role.path} path={role.path} element={<DashboardPlaceholder />} />)}
            <Route path="*" element={<Navigate to="/super-admin" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

export default AppLayout
