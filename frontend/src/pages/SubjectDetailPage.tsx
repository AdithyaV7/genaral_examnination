import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { Plus, UserMinus } from 'lucide-react'
import { createExam, createExamType, listExamTypes, type ExamType } from '../api/exams'
import { enrolStudents, getSubject, listEnrolments, unenrolStudent } from '../api/subjects'
import { StudentPicker } from '../components/StudentPicker'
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
  Tabs,
  btnDanger,
  btnPrimary,
  btnSecondary,
  formatDate,
  inputCls,
  tdCls,
  thCls,
} from '../components/ui'

type Tab = 'exam-types' | 'enrolments'

export function SubjectDetailPage() {
  const { subjectId = '' } = useParams()
  const { hasPermission } = useAuth()
  const canEnrolments = hasPermission('enrolments.manage') || hasPermission('students.view')
  const [tab, setTab] = useState<Tab>('exam-types')

  const subject = useQuery({ queryKey: ['subjects', subjectId], queryFn: () => getSubject(subjectId) })

  const tabs: { id: Tab; label: string }[] = [{ id: 'exam-types', label: 'Exam Types' }]
  if (canEnrolments) tabs.push({ id: 'enrolments', label: 'Enrolments' })

  return (
    <>
      <PageHeader
        back={
          subject.data?.term_id
            ? { to: `/terms/${subject.data.term_id}`, label: 'Term' }
            : { to: '/terms', label: 'Terms' }
        }
        title={subject.data?.name ?? 'Subject'}
        subtitle={
          subject.data && (
            <>
              <span className="font-mono">{subject.data.code}</span>
              {subject.data.description ? ` · ${subject.data.description}` : ''}
            </>
          )
        }
      />
      <ErrorNotice error={subject.error} />
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'exam-types' && <ExamTypesTab subjectId={subjectId} />}
      {tab === 'enrolments' && canEnrolments && <EnrolmentsTab subjectId={subjectId} />}
    </>
  )
}

function ExamTypesTab({ subjectId }: { subjectId: string }) {
  const { hasPermission } = useAuth()
  const qc = useQueryClient()
  const canCreate = hasPermission('exam_types.manage')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', weight_percent: '', requires_registration: false })

  const types = useQuery({ queryKey: ['subjects', subjectId, 'exam-types'], queryFn: () => listExamTypes(subjectId) })

  const create = useMutation({
    mutationFn: () =>
      createExamType(subjectId, {
        name: form.name.trim(),
        weight_percent: form.weight_percent === '' ? null : Number(form.weight_percent),
        requires_registration: form.requires_registration,
      }),
    onSuccess: async () => {
      setForm({ name: '', weight_percent: '', requires_registration: false })
      setShowForm(false)
      await qc.invalidateQueries({ queryKey: ['subjects', subjectId, 'exam-types'] })
    },
  })

  return (
    <>
      {canCreate && (
        <div className="mb-4">
          <button type="button" className={showForm ? btnSecondary : btnPrimary} onClick={() => setShowForm((s) => !s)}>
            <Plus className="h-4 w-4" aria-hidden />
            {showForm ? 'Cancel' : 'New exam type'}
          </button>
        </div>
      )}

      {showForm && canCreate && (
        <FormPanel title="Create exam type" onSubmit={() => create.mutate()}>
          <div className="grid items-end gap-3 sm:grid-cols-3">
            <Field label="Name">
              {(id) => (
                <input id={id} className={inputCls} required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              )}
            </Field>
            <Field label="Weight %">
              {(id) => (
                <input id={id} type="number" min={0} max={100} step="0.01" className={inputCls} value={form.weight_percent} onChange={(e) => setForm((f) => ({ ...f, weight_percent: e.target.value }))} />
              )}
            </Field>
            <label className="flex items-center gap-2 pb-2 text-sm">
              <input
                type="checkbox"
                checked={form.requires_registration}
                onChange={(e) => setForm((f) => ({ ...f, requires_registration: e.target.checked }))}
              />
              Requires per-exam registration
            </label>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <button type="submit" className={btnPrimary} disabled={create.isPending}>
              {create.isPending ? 'Creating…' : 'Create exam type'}
            </button>
            <ErrorNotice error={create.error} />
          </div>
        </FormPanel>
      )}

      {types.isLoading && <Loading />}
      <ErrorNotice error={types.error} />
      {types.data && types.data.length === 0 && <Empty>No exam types yet.</Empty>}
      <div className="space-y-8">
        {types.data?.map((type) => (
          <ExamTypeSection key={type.id} type={type} subjectId={subjectId} />
        ))}
      </div>
    </>
  )
}

function ExamTypeSection({ type, subjectId }: { type: ExamType; subjectId: string }) {
  const { hasPermission } = useAuth()
  const qc = useQueryClient()
  const canCreate = hasPermission('exams.manage')
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ title: '', held_on: '' })

  const create = useMutation({
    mutationFn: () => createExam(type.id, { title: form.title.trim(), held_on: form.held_on || null }),
    onSuccess: async () => {
      setForm({ title: '', held_on: '' })
      setAdding(false)
      await qc.invalidateQueries({ queryKey: ['subjects', subjectId, 'exam-types'] })
    },
  })

  const exams = type.exams ?? []

  return (
    <section>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold">{type.name}</h3>
          <p className="text-xs text-[var(--muted)]">
            {type.weight_percent != null ? `${type.weight_percent}% weight · ` : ''}
            {type.requires_registration ? 'Per-exam registration' : 'Uses subject enrolments'}
          </p>
        </div>
        {canCreate && (
          <button type="button" className={btnSecondary} onClick={() => setAdding((a) => !a)}>
            <Plus className="h-4 w-4" aria-hidden />
            {adding ? 'Cancel' : 'Add exam'}
          </button>
        )}
      </div>

      {adding && canCreate && (
        <FormPanel title={`New ${type.name} exam`} onSubmit={() => create.mutate()}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Title">
              {(id) => (
                <input id={id} className={inputCls} required value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
              )}
            </Field>
            <Field label="Held on">
              {(id) => (
                <input id={id} type="date" className={inputCls} value={form.held_on} onChange={(e) => setForm((f) => ({ ...f, held_on: e.target.value }))} />
              )}
            </Field>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <button type="submit" className={btnPrimary} disabled={create.isPending}>
              {create.isPending ? 'Creating…' : 'Create exam'}
            </button>
            <ErrorNotice error={create.error} />
          </div>
        </FormPanel>
      )}

      {exams.length === 0 ? (
        <Empty>No exams under this type.</Empty>
      ) : (
        <TableWrap>
          <thead>
            <tr>
              <th className={thCls}>Exam</th>
              <th className={thCls}>Held on</th>
              <th className={thCls}>Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {exams.map((exam) => (
              <tr key={exam.id} className="hover:bg-[var(--bg)]">
                <td className={tdCls}>
                  <Link to={`/exams/${exam.id}`} className="font-medium text-[var(--accent)] hover:underline">
                    {exam.title}
                  </Link>
                </td>
                <td className={tdCls}>{formatDate(exam.held_on)}</td>
                <td className={tdCls}>
                  <StatusBadge status={exam.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </section>
  )
}

function EnrolmentsTab({ subjectId }: { subjectId: string }) {
  const { hasPermission } = useAuth()
  const qc = useQueryClient()
  const canManage = hasPermission('enrolments.manage')
  const key = ['subjects', subjectId, 'enrolments']

  const enrolments = useQuery({ queryKey: key, queryFn: () => listEnrolments(subjectId) })

  const enrol = useMutation({
    mutationFn: (ids: string[]) => enrolStudents(subjectId, ids),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  })
  const unenrol = useMutation({
    mutationFn: (studentId: string) => unenrolStudent(subjectId, studentId),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  })

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div>
        <h2 className="mb-3 text-lg font-semibold">Enrolled students ({enrolments.data?.length ?? 0})</h2>
        {enrolments.isLoading && <Loading />}
        <ErrorNotice error={enrolments.error} />
        <ErrorNotice error={unenrol.error} />
        {enrolments.data && enrolments.data.length === 0 && <Empty>No students enrolled.</Empty>}
        {enrolments.data && enrolments.data.length > 0 && (
          <TableWrap>
            <thead>
              <tr>
                <th className={thCls}>Index no.</th>
                <th className={thCls}>Name</th>
                {canManage && <th className={thCls} />}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {enrolments.data.map((s) => (
                <tr key={s.id}>
                  <td className={`${tdCls} font-mono text-xs`}>{s.index_no}</td>
                  <td className={tdCls}>{s.full_name}</td>
                  {canManage && (
                    <td className={`${tdCls} text-right`}>
                      <button
                        type="button"
                        className={btnDanger}
                        disabled={unenrol.isPending}
                        onClick={() => unenrol.mutate(s.id)}
                        aria-label={`Remove ${s.full_name}`}
                      >
                        <UserMinus className="h-4 w-4" aria-hidden />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </div>

      {canManage && (
        <div>
          <h2 className="mb-3 text-lg font-semibold">Enrol students</h2>
          <StudentPicker
            exclude={enrolments.data?.map((s) => s.id)}
            submitLabel="Enrol selected"
            pending={enrol.isPending}
            onSubmit={(ids) => enrol.mutate(ids)}
          />
          <div className="mt-2">
            <ErrorNotice error={enrol.error} />
          </div>
        </div>
      )}
    </div>
  )
}
