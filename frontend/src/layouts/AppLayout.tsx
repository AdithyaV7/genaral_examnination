import { useCallback, useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import {
  CalendarRange,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PenLine,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '../lib/auth'

const STORAGE_KEY = 'exam.sidebar.collapsed'

type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  /** Visible when the user has at least one. Omit for "always". */
  anyOf?: string[]
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/terms', label: 'Terms', icon: CalendarRange, anyOf: ['terms.manage', 'exams.view'] },
  { to: '/students', label: 'Students', icon: GraduationCap, anyOf: ['students.view', 'students.manage'] },
  { to: '/marking', label: 'My Marking', icon: PenLine, anyOf: ['marks.enter'] },
  { to: '/moderation', label: 'Moderation', icon: ClipboardCheck, anyOf: ['marks.moderate'] },
  { to: '/users', label: 'Users', icon: Users, anyOf: ['users.manage', 'users.view'] },
]

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export function AppLayout() {
  const { user, logout, hasPermission } = useAuth()
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem(STORAGE_KEY, next ? '1' : '0')
      } catch {
        /* storage unavailable — keep in-memory state only */
      }
      return next
    })
  }, [])

  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drawerOpen])

  const items = NAV_ITEMS.filter((item) => !item.anyOf || item.anyOf.some(hasPermission))
  const roles = (user?.roles ?? []).join(', ')

  // Labels are hidden only on desktop when collapsed; the mobile drawer always shows them.
  const labelClass = collapsed ? 'md:hidden' : ''

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-3 sm:px-4">
        <button
          type="button"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink)] hover:bg-[var(--bg)] md:hidden"
          aria-label={drawerOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={drawerOpen}
          onClick={() => setDrawerOpen((o) => !o)}
        >
          {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <button
          type="button"
          className="hidden h-9 w-9 items-center justify-center rounded-lg text-[var(--ink)] hover:bg-[var(--bg)] md:inline-flex"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-pressed={collapsed}
          onClick={toggleCollapsed}
        >
          {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
        </button>

        <span className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
          Exam System
        </span>

        <div className="ml-auto flex items-center gap-3">
          <div className="hidden text-right leading-tight sm:block">
            <p className="text-sm font-medium">{user?.name}</p>
            {roles && <p className="text-xs text-[var(--muted)]">{roles}</p>}
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            aria-label="Sign out"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm hover:bg-[var(--bg)]"
          >
            <LogOut className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </header>

      <div className="flex">
        {drawerOpen && (
          <div
            className="fixed inset-x-0 bottom-0 top-14 z-20 bg-[var(--ink)]/40 md:hidden"
            onClick={() => setDrawerOpen(false)}
            aria-hidden
          />
        )}

        <aside
          className={[
            'fixed bottom-0 left-0 top-14 z-30 w-64 shrink-0 overflow-y-auto border-r border-[var(--border)] bg-[var(--surface)] transition-transform duration-200',
            'md:sticky md:z-10 md:h-[calc(100dvh-3.5rem)] md:translate-x-0 md:transition-[width]',
            drawerOpen ? 'translate-x-0' : '-translate-x-full',
            collapsed ? 'md:w-16' : 'md:w-60',
          ].join(' ')}
          aria-label="Primary"
        >
          <nav className="flex flex-col gap-1 p-2">
            {items.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                title={collapsed ? label : undefined}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) =>
                  [
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition',
                    collapsed ? 'md:justify-center md:px-0' : '',
                    isActive
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--ink)] hover:bg-[var(--bg)]',
                  ].join(' ')
                }
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden />
                <span className={labelClass}>{label}</span>
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
