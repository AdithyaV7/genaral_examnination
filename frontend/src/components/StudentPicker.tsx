import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { listStudents } from '../api/students'
import { ErrorNotice, btnPrimary, inputCls } from './ui'

type Props = {
  /** Student ids to hide (already enrolled / registered). */
  exclude?: string[]
  submitLabel: string
  pending?: boolean
  onSubmit: (studentIds: string[]) => void
}

/** Search students, tick several, submit the selection. */
export function StudentPicker({ exclude = [], submitLabel, pending, onSubmit }: Props) {
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const query = useQuery({
    queryKey: ['students', { q, page: 1 }],
    queryFn: () => listStudents({ q }),
  })

  const rows = (query.data?.items ?? []).filter((s) => !exclude.includes(s.id))

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--muted)]" aria-hidden />
        <input
          className={`${inputCls} pl-9`}
          placeholder="Search by index no., name or email"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search students"
        />
      </div>
      <ErrorNotice error={query.error} />
      <ul className="max-h-56 divide-y divide-[var(--border)] overflow-y-auto text-sm">
        {rows.map((s) => (
          <li key={s.id}>
            <label className="flex cursor-pointer items-center gap-3 px-1 py-2 hover:bg-[var(--bg)]">
              <input
                type="checkbox"
                checked={selected.includes(s.id)}
                onChange={() => toggle(s.id)}
              />
              <span className="w-28 font-mono text-xs">{s.index_no}</span>
              <span>{s.full_name}</span>
            </label>
          </li>
        ))}
        {!query.isLoading && rows.length === 0 && (
          <li className="px-1 py-3 text-[var(--muted)]">No matching students.</li>
        )}
      </ul>
      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs text-[var(--muted)]">{selected.length} selected</span>
        <button
          type="button"
          className={btnPrimary}
          disabled={selected.length === 0 || pending}
          onClick={() => {
            onSubmit(selected)
            setSelected([])
          }}
        >
          {pending ? 'Saving…' : submitLabel}
        </button>
      </div>
    </div>
  )
}
