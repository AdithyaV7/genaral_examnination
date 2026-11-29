import { useId, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronLeft, Loader2 } from 'lucide-react'
import { errorMessage } from '../api/common'

export const inputCls =
  'w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--accent)] disabled:bg-[var(--bg)] disabled:text-[var(--muted)]'

const btnBase =
  'inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60'
export const btnPrimary = `${btnBase} bg-[var(--accent)] text-white hover:bg-[var(--accent-strong)]`
export const btnSecondary = `${btnBase} border border-[var(--border)] bg-white hover:bg-[var(--bg)]`
export const btnDanger = `${btnBase} border border-[var(--danger)]/40 bg-white text-[var(--danger)] hover:bg-red-50`

export const thCls = 'px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-[var(--muted)]'
export const tdCls = 'px-3 py-2.5 align-middle'

export function PageHeader({
  title,
  subtitle,
  actions,
  back,
}: {
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  /** `to: -1` navigates browser history back. */
  back?: { to: string | -1; label: string }
}) {
  const navigate = useNavigate()
  const backCls =
    'mb-2 inline-flex items-center gap-1 text-sm text-[var(--muted)] hover:text-[var(--accent)]'
  return (
    <div className="mb-6">
      {back &&
        (back.to === -1 ? (
          <button type="button" className={backCls} onClick={() => void navigate(-1)}>
            <ChevronLeft className="h-4 w-4" aria-hidden />
            {back.label}
          </button>
        ) : (
          <Link to={back.to} className={backCls}>
            <ChevronLeft className="h-4 w-4" aria-hidden />
            {back.label}
          </Link>
        ))}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold text-[var(--ink)]">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-[var(--muted)]">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  )
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <p className="flex items-center gap-2 py-6 text-sm text-[var(--muted)]" role="status">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      {label}
    </p>
  )
}

export function ErrorNotice({ error }: { error: unknown }) {
  if (!error) return null
  return (
    <p
      role="alert"
      className="rounded-lg border border-[var(--danger)]/30 bg-red-50 px-3 py-2 text-sm text-[var(--danger)]"
    >
      {errorMessage(error)}
    </p>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg border border-dashed border-[var(--border)] px-4 py-8 text-center text-sm text-[var(--muted)]">
      {children}
    </p>
  )
}

const STATUS_TONES: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  pending: 'bg-slate-100 text-slate-700',
  initiated: 'bg-sky-100 text-sky-800',
  active: 'bg-emerald-100 text-emerald-800',
  marking: 'bg-amber-100 text-amber-800',
  in_progress: 'bg-amber-100 text-amber-800',
  moderation: 'bg-violet-100 text-violet-800',
  submitted: 'bg-violet-100 text-violet-800',
  approved: 'bg-emerald-100 text-emerald-800',
  published: 'bg-emerald-200 text-emerald-900',
  returned: 'bg-red-100 text-red-800',
  closed: 'bg-slate-200 text-slate-700',
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATUS_TONES[status] ?? 'bg-slate-100 text-slate-700'}`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  )
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string
  children: (id: string) => ReactNode
  hint?: string
}) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      {children(id)}
      {hint && <p className="mt-1 text-xs text-[var(--muted)]">{hint}</p>}
    </div>
  )
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: T; label: string }[]
  value: T
  onChange: (id: T) => void
}) {
  return (
    <div className="mb-5 flex gap-1 border-b border-[var(--border)]" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={value === tab.id}
          onClick={() => onChange(tab.id)}
          className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium transition ${
            value === tab.id
              ? 'border-[var(--accent)] text-[var(--accent)]'
              : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}

/** Bordered panel used for inline create forms — intentionally flat. */
export function FormPanel({
  title,
  children,
  onSubmit,
}: {
  title: string
  children: ReactNode
  onSubmit: () => void
}) {
  return (
    <form
      className="mb-6 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
    >
      <h2 className="mb-3 text-sm font-semibold">{title}</h2>
      {children}
    </form>
  )
}

export function TableWrap({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface)]">
      <table className="w-full min-w-[32rem] divide-y divide-[var(--border)] text-sm">{children}</table>
    </div>
  )
}

export function formatDate(value?: string | null): string {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString()
}
