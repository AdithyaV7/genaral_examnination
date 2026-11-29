import { useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react'
import { createStudent, listStudents } from '../api/students'
import { useAuth } from '../lib/auth'
import {
  Empty,
  ErrorNotice,
  Field,
  FormPanel,
  Loading,
  PageHeader,
  TableWrap,
  btnPrimary,
  btnSecondary,
  inputCls,
  tdCls,
  thCls,
} from '../components/ui'

const emptyForm = { index_no: '', full_name: '', email: '' }

export function StudentsPage() {
  const { hasPermission } = useAuth()
  const qc = useQueryClient()
  const canCreate = hasPermission('students.manage')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const students = useQuery({
    queryKey: ['students', { q, page }],
    queryFn: () => listStudents({ q, page }),
    placeholderData: keepPreviousData,
  })

  const create = useMutation({
    mutationFn: () =>
      createStudent({
        index_no: form.index_no.trim(),
        full_name: form.full_name.trim(),
        email: form.email.trim() || null,
      }),
    onSuccess: async () => {
      setForm(emptyForm)
      setShowForm(false)
      await qc.invalidateQueries({ queryKey: ['students'] })
    },
  })

  const set = (key: keyof typeof emptyForm) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  const meta = students.data?.meta
  const lastPage = meta?.last_page ?? 1

  return (
    <>
      <PageHeader
        title="Students"
        subtitle={meta?.total != null ? `${meta.total} students` : undefined}
        actions={
          canCreate && (
            <button type="button" className={showForm ? btnSecondary : btnPrimary} onClick={() => setShowForm((s) => !s)}>
              <Plus className="h-4 w-4" aria-hidden />
              {showForm ? 'Cancel' : 'New student'}
            </button>
          )
        }
      />

      {showForm && canCreate && (
        <FormPanel title="Create student" onSubmit={() => create.mutate()}>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Index no.">{(id) => <input id={id} className={inputCls} required value={form.index_no} onChange={set('index_no')} />}</Field>
            <Field label="Full name">{(id) => <input id={id} className={inputCls} required value={form.full_name} onChange={set('full_name')} />}</Field>
            <Field label="Email">{(id) => <input id={id} type="email" className={inputCls} value={form.email} onChange={set('email')} />}</Field>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <button type="submit" className={btnPrimary} disabled={create.isPending}>
              {create.isPending ? 'Creating…' : 'Create student'}
            </button>
            <ErrorNotice error={create.error} />
          </div>
        </FormPanel>
      )}

      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--muted)]" aria-hidden />
        <input
          className={`${inputCls} pl-9`}
          placeholder="Search students"
          aria-label="Search students"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setPage(1)
          }}
        />
      </div>

      {students.isLoading && <Loading />}
      <ErrorNotice error={students.error} />
      {students.data && students.data.items.length === 0 && <Empty>No students found.</Empty>}
      {students.data && students.data.items.length > 0 && (
        <>
          <TableWrap>
            <thead>
              <tr>
                <th className={thCls}>Index no.</th>
                <th className={thCls}>Name</th>
                <th className={thCls}>Email</th>
                <th className={thCls}>Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {students.data.items.map((s) => (
                <tr key={s.id} className="hover:bg-[var(--bg)]">
                  <td className={`${tdCls} font-mono text-xs`}>{s.index_no}</td>
                  <td className={tdCls}>{s.full_name}</td>
                  <td className={tdCls}>{s.email ?? '—'}</td>
                  <td className={tdCls}>{s.is_active === false ? 'No' : 'Yes'}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          {lastPage > 1 && (
            <div className="mt-3 flex items-center justify-end gap-3 text-sm">
              <span className="text-[var(--muted)]">
                Page {meta?.current_page ?? page} of {lastPage}
              </span>
              <button type="button" className={btnSecondary} disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">
                <ChevronLeft className="h-4 w-4" aria-hidden />
              </button>
              <button type="button" className={btnSecondary} disabled={page >= lastPage} onClick={() => setPage((p) => p + 1)} aria-label="Next page">
                <ChevronRight className="h-4 w-4" aria-hidden />
              </button>
            </div>
          )}
        </>
      )}
    </>
  )
}
