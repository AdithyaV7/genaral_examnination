import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { createTerm, listTerms } from '../api/terms'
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

export function TermsPage() {
  const { hasPermission } = useAuth()
  const qc = useQueryClient()
  const canCreate = hasPermission('terms.manage')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', code: '', starts_on: '', ends_on: '', status: 'draft' })

  const terms = useQuery({ queryKey: ['terms'], queryFn: listTerms })

  const create = useMutation({
    mutationFn: () =>
      createTerm({
        name: form.name.trim(),
        code: form.code.trim(),
        starts_on: form.starts_on || null,
        ends_on: form.ends_on || null,
        status: form.status as 'draft' | 'active' | 'closed',
      }),
    onSuccess: async () => {
      setForm({ name: '', code: '', starts_on: '', ends_on: '', status: 'draft' })
      setShowForm(false)
      await qc.invalidateQueries({ queryKey: ['terms'] })
    },
  })

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  return (
    <>
      <PageHeader
        title="Terms"
        subtitle="Academic terms and their subjects."
        actions={
          canCreate && (
            <button type="button" className={showForm ? btnSecondary : btnPrimary} onClick={() => setShowForm((s) => !s)}>
              <Plus className="h-4 w-4" aria-hidden />
              {showForm ? 'Cancel' : 'New term'}
            </button>
          )
        }
      />

      {showForm && canCreate && (
        <FormPanel title="Create term" onSubmit={() => create.mutate()}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Field label="Name">{(id) => <input id={id} className={inputCls} required value={form.name} onChange={set('name')} />}</Field>
            <Field label="Code">{(id) => <input id={id} className={inputCls} required value={form.code} onChange={set('code')} />}</Field>
            <Field label="Starts on">{(id) => <input id={id} type="date" className={inputCls} value={form.starts_on} onChange={set('starts_on')} />}</Field>
            <Field label="Ends on">{(id) => <input id={id} type="date" className={inputCls} value={form.ends_on} onChange={set('ends_on')} />}</Field>
            <Field label="Status">
              {(id) => (
                <select id={id} className={inputCls} value={form.status} onChange={set('status')}>
                  <option value="draft">Draft</option>
                  <option value="active">Active</option>
                  <option value="closed">Closed</option>
                </select>
              )}
            </Field>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <button type="submit" className={btnPrimary} disabled={create.isPending}>
              {create.isPending ? 'Creating…' : 'Create term'}
            </button>
            <ErrorNotice error={create.error} />
          </div>
        </FormPanel>
      )}

      {terms.isLoading && <Loading />}
      <ErrorNotice error={terms.error} />
      {terms.data && terms.data.length === 0 && <Empty>No terms yet.</Empty>}
      {terms.data && terms.data.length > 0 && (
        <TableWrap>
          <thead>
            <tr>
              <th className={thCls}>Term</th>
              <th className={thCls}>Code</th>
              <th className={thCls}>Dates</th>
              <th className={thCls}>Subjects</th>
              <th className={thCls}>Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {terms.data.map((t) => (
              <tr key={t.id} className="hover:bg-[var(--bg)]">
                <td className={tdCls}>
                  <Link to={`/terms/${t.id}`} className="font-medium text-[var(--accent)] hover:underline">
                    {t.name}
                  </Link>
                </td>
                <td className={`${tdCls} font-mono text-xs`}>{t.code}</td>
                <td className={tdCls}>
                  {formatDate(t.starts_on)} – {formatDate(t.ends_on)}
                </td>
                <td className={tdCls}>{t.subjects_count ?? '—'}</td>
                <td className={tdCls}>
                  <StatusBadge status={t.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </>
  )
}
