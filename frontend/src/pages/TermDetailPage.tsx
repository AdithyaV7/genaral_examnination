import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { getTerm } from '../api/terms'
import { createSubject, listSubjects } from '../api/subjects'
import { useAuth } from '../lib/auth'
import {
  Empty,
  ErrorNotice,
  Field,
  FormPanel,
  Loading,
  PageHeader,
  StatusBadge,
  TableWrap,
  btnPrimary,
  btnSecondary,
  formatDate,
  inputCls,
  tdCls,
  thCls,
} from '../components/ui'

export function TermDetailPage() {
  const { termId = '' } = useParams()
  const { hasPermission } = useAuth()
  const qc = useQueryClient()
  const canCreate = hasPermission('subjects.manage')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ code: '', name: '', description: '' })

  const term = useQuery({ queryKey: ['terms', termId], queryFn: () => getTerm(termId) })
  const subjects = useQuery({ queryKey: ['terms', termId, 'subjects'], queryFn: () => listSubjects(termId) })

  const create = useMutation({
    mutationFn: () =>
      createSubject(termId, {
        code: form.code.trim(),
        name: form.name.trim(),
        description: form.description.trim() || null,
      }),
    onSuccess: async () => {
      setForm({ code: '', name: '', description: '' })
      setShowForm(false)
      await qc.invalidateQueries({ queryKey: ['terms', termId, 'subjects'] })
    },
  })

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  return (
    <>
      <PageHeader
        back={{ to: '/terms', label: 'Terms' }}
        title={term.data?.name ?? 'Term'}
        subtitle={
          term.data && (
            <span className="inline-flex flex-wrap items-center gap-2">
              <span className="font-mono">{term.data.code}</span>
              <span>
                {formatDate(term.data.starts_on)} – {formatDate(term.data.ends_on)}
              </span>
              <StatusBadge status={term.data.status} />
            </span>
          )
        }
        actions={
          canCreate && (
            <button type="button" className={showForm ? btnSecondary : btnPrimary} onClick={() => setShowForm((s) => !s)}>
              <Plus className="h-4 w-4" aria-hidden />
              {showForm ? 'Cancel' : 'New subject'}
            </button>
          )
        }
      />
      <ErrorNotice error={term.error} />

      {showForm && canCreate && (
        <FormPanel title="Create subject" onSubmit={() => create.mutate()}>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Code">{(id) => <input id={id} className={inputCls} required value={form.code} onChange={set('code')} />}</Field>
            <Field label="Name">{(id) => <input id={id} className={inputCls} required value={form.name} onChange={set('name')} />}</Field>
            <Field label="Description">{(id) => <input id={id} className={inputCls} value={form.description} onChange={set('description')} />}</Field>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <button type="submit" className={btnPrimary} disabled={create.isPending}>
              {create.isPending ? 'Creating…' : 'Create subject'}
            </button>
            <ErrorNotice error={create.error} />
          </div>
        </FormPanel>
      )}

      <h2 className="mb-3 text-lg font-semibold">Subjects</h2>
      {subjects.isLoading && <Loading />}
      <ErrorNotice error={subjects.error} />
      {subjects.data && subjects.data.length === 0 && <Empty>No subjects in this term yet.</Empty>}
      {subjects.data && subjects.data.length > 0 && (
        <TableWrap>
          <thead>
            <tr>
              <th className={thCls}>Code</th>
              <th className={thCls}>Subject</th>
              <th className={thCls}>Exam types</th>
              <th className={thCls}>Students</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {subjects.data.map((s) => (
              <tr key={s.id} className="hover:bg-[var(--bg)]">
                <td className={`${tdCls} font-mono text-xs`}>{s.code}</td>
                <td className={tdCls}>
                  <Link to={`/subjects/${s.id}`} className="font-medium text-[var(--accent)] hover:underline">
                    {s.name}
                  </Link>
                  {s.description && <p className="text-xs text-[var(--muted)]">{s.description}</p>}
                </td>
                <td className={tdCls}>{s.exam_types?.length ?? '—'}</td>
                <td className={tdCls}>{s.students_count ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </>
  )
}
