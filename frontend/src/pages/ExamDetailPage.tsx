import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { Lock, Plus, Trash2, UserPlus, X } from 'lucide-react'
import {
  COMPONENT_TYPES,
  bulkCreateQuestions,
  createComponent,
  deleteComponent,
  getExam,
  listCandidates,
  registerCandidates,
  runExamWorkflow,
  type ComponentType,
  type Exam,
  type ExamComponent,
  type WorkflowAction,
} from '../api/exams'
import { assignMarker, removeMarker } from '../api/marks'
import { listUsers } from '../api/users'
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

type Tab = 'structure' | 'candidates' | 'markers'

const TABS: { id: Tab; label: string }[] = [
  { id: 'structure', label: 'Structure' },
  { id: 'candidates', label: 'Candidates' },
  { id: 'markers', label: 'Markers' },
]

export function ExamDetailPage() {
  const { examId = '' } = useParams()
  const { hasPermission } = useAuth()
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>('structure')

  const exam = useQuery({ queryKey: ['exams', examId], queryFn: () => getExam(examId) })

  const workflow = useMutation({
    mutationFn: (action: WorkflowAction) => runExamWorkflow(examId, action),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['exams', examId] }),
  })

  const data = exam.data
  const run = (action: WorkflowAction, message: string) => {
    if (window.confirm(message)) workflow.mutate(action)
  }

  const canInitiate = hasPermission('exams.initiate') && data?.status === 'draft'
  const canOpenMarking =
    (hasPermission('exams.manage') || hasPermission('markers.assign')) &&
    (data?.status === 'initiated' || data?.status === 'moderation')
  const canPublish = hasPermission('exams.publish') && data?.status === 'approved'

  return (
    <>
      <PageHeader
        back={{ to: -1, label: 'Back' }}
        title={data?.title ?? 'Exam'}
        subtitle={
          data && (
            <span className="inline-flex flex-wrap items-center gap-2">
              {data.exam_type?.name && <span>{data.exam_type.name}</span>}
              <span>Held {formatDate(data.held_on)}</span>
              <span>{data.candidates_count ?? 0} candidates</span>
              <StatusBadge status={data.status} />
            </span>
          )
        }
        actions={
          <>
            {canInitiate && (
              <button
                type="button"
                className={btnPrimary}
                disabled={workflow.isPending}
                onClick={() =>
                  run('initiate', 'Initiate this exam? The structure (components and questions) will be frozen.')
                }
              >
                Initiate
              </button>
            )}
            {canOpenMarking && (
              <button
                type="button"
                className={btnPrimary}
                disabled={workflow.isPending}
                onClick={() => run('open-marking', 'Open marking for assigned markers?')}
              >
                Open Marking
              </button>
            )}
            {canPublish && (
              <button
                type="button"
                className={btnPrimary}
                disabled={workflow.isPending}
                onClick={() => run('publish', 'Publish results for this exam?')}
              >
                Publish
              </button>
            )}
          </>
        }
      />
      {exam.isLoading && <Loading />}
      <ErrorNotice error={exam.error} />
      <div className="mb-4">
        <ErrorNotice error={workflow.error} />
      </div>

      {data && (
        <>
          <Tabs tabs={TABS} value={tab} onChange={setTab} />
          {tab === 'structure' && <StructureTab exam={data} />}
          {tab === 'candidates' && <CandidatesTab exam={data} />}
          {tab === 'markers' && <MarkersTab exam={data} />}
        </>
      )}
    </>
  )
}

/* -------------------------------- Structure -------------------------------- */

function StructureTab({ exam }: { exam: Exam }) {
  const { hasPermission } = useAuth()
  const qc = useQueryClient()
  const canEdit = hasPermission('exams.manage') && exam.status === 'draft'
  const frozen = exam.status !== 'draft'
  const [form, setForm] = useState<{ name: string; type: ComponentType }>({ name: '', type: 'essay' })

  const refresh = () => qc.invalidateQueries({ queryKey: ['exams', exam.id] })

  const create = useMutation({
    mutationFn: () =>
      createComponent(exam.id, {
        name: form.name.trim(),
        type: form.type,
        sort_order: (exam.components?.length ?? 0) + 1,
      }),
    onSuccess: async () => {
      setForm((f) => ({ ...f, name: '' }))
      await refresh()
    },
  })
  const remove = useMutation({
    mutationFn: (id: string) => deleteComponent(id),
    onSuccess: refresh,
  })

  const components = exam.components ?? []

  return (
    <>
      {frozen && (
        <p className="mb-4 inline-flex items-center gap-2 text-sm text-[var(--muted)]">
          <Lock className="h-4 w-4" aria-hidden /> Structure is frozen after initiation.
        </p>
      )}

      {canEdit && (
        <FormPanel title="Add component" onSubmit={() => create.mutate()}>
          <div className="grid items-end gap-3 sm:grid-cols-[1fr_12rem_auto]">
            <Field label="Name">
              {(id) => (
                <input id={id} className={inputCls} required placeholder="e.g. Paper 1" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              )}
            </Field>
            <Field label="Type">
              {(id) => (
                <select id={id} className={inputCls} value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as ComponentType }))}>
                  {COMPONENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <button type="submit" className={btnPrimary} disabled={create.isPending}>
              <Plus className="h-4 w-4" aria-hidden /> Add
            </button>
          </div>
          <div className="mt-2">
            <ErrorNotice error={create.error} />
          </div>
        </FormPanel>
      )}
      <ErrorNotice error={remove.error} />

      {components.length === 0 ? (
        <Empty>No components yet.</Empty>
      ) : (
        <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)]">
          {components.map((c) => (
            <ComponentRow
              key={c.id}
              component={c}
              canEdit={canEdit}
              onDelete={() => {
                if (window.confirm(`Delete component "${c.name}"?`)) remove.mutate(c.id)
              }}
              onChanged={refresh}
            />
          ))}
        </div>
      )}
    </>
  )
}

function ComponentRow({
  component,
  canEdit,
  onDelete,
  onChanged,
}: {
  component: ExamComponent
  canEdit: boolean
  onDelete: () => void
  onChanged: () => Promise<unknown>
}) {
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ count: '5', max_marks: '10', label_prefix: 'Q' })

  const addQuestions = useMutation({
    mutationFn: () =>
      bulkCreateQuestions(component.id, {
        count: Number(form.count),
        max_marks: Number(form.max_marks),
        label_prefix: form.label_prefix.trim() || undefined,
      }),
    onSuccess: async () => {
      setAdding(false)
      await onChanged()
    },
  })

  const questions = component.questions ?? []
  const total = questions.reduce((sum, q) => sum + q.max_marks, 0)

  return (
    <div className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold">{component.name}</h3>
          <p className="text-xs text-[var(--muted)]">
            <span className="capitalize">{component.type}</span> · {questions.length} questions · {total} marks
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={component.marking_status} />
          {canEdit && (
            <>
              <button type="button" className={btnSecondary} onClick={() => setAdding((a) => !a)}>
                <Plus className="h-4 w-4" aria-hidden />
                {adding ? 'Cancel' : 'Questions'}
              </button>
              <button type="button" className={btnDanger} onClick={onDelete} aria-label={`Delete ${component.name}`}>
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </>
          )}
        </div>
      </div>

      {adding && canEdit && (
        <form
          className="mt-3 grid items-end gap-3 rounded-lg bg-[var(--bg)] p-3 sm:grid-cols-[repeat(3,1fr)_auto]"
          onSubmit={(e) => {
            e.preventDefault()
            addQuestions.mutate()
          }}
        >
          <Field label="How many">
            {(id) => (
              <input id={id} type="number" min={1} max={100} required className={inputCls} value={form.count} onChange={(e) => setForm((f) => ({ ...f, count: e.target.value }))} />
            )}
          </Field>
          <Field label="Max marks each">
            {(id) => (
              <input id={id} type="number" min={0.01} step="0.01" required className={inputCls} value={form.max_marks} onChange={(e) => setForm((f) => ({ ...f, max_marks: e.target.value }))} />
            )}
          </Field>
          <Field label="Label prefix">
            {(id) => (
              <input id={id} className={inputCls} value={form.label_prefix} onChange={(e) => setForm((f) => ({ ...f, label_prefix: e.target.value }))} />
            )}
          </Field>
          <button type="submit" className={btnPrimary} disabled={addQuestions.isPending}>
            {addQuestions.isPending ? 'Adding…' : 'Add questions'}
          </button>
          <div className="sm:col-span-4">
            <ErrorNotice error={addQuestions.error} />
          </div>
        </form>
      )}

      {questions.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {questions.map((q) => (
            <li key={q.id} className="rounded-md border border-[var(--border)] px-2 py-0.5 text-xs">
              {q.label || `Q${q.number}`} <span className="text-[var(--muted)]">/ {q.max_marks}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* -------------------------------- Candidates ------------------------------- */

function CandidatesTab({ exam }: { exam: Exam }) {
  const { hasPermission } = useAuth()
  const qc = useQueryClient()
  const key = ['exams', exam.id, 'candidates']
  const canRegister = hasPermission('enrolments.manage') && Boolean(exam.exam_type?.requires_registration)

  const candidates = useQuery({ queryKey: key, queryFn: () => listCandidates(exam.id) })

  const register = useMutation({
    mutationFn: (ids: string[]) => registerCandidates(exam.id, ids),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: key }),
        qc.invalidateQueries({ queryKey: ['exams', exam.id], exact: true }),
      ])
    },
  })

  return (
    <div className={canRegister ? 'grid gap-6 lg:grid-cols-[1fr_22rem]' : ''}>
      <div>
        <h2 className="mb-3 text-lg font-semibold">Candidates ({candidates.data?.length ?? 0})</h2>
        {candidates.isLoading && <Loading />}
        <ErrorNotice error={candidates.error} />
        {candidates.data && candidates.data.length === 0 && (
          <Empty>
            {exam.exam_type?.requires_registration
              ? 'No students registered for this exam yet.'
              : 'No candidates — enrol students in the subject first.'}
          </Empty>
        )}
        {candidates.data && candidates.data.length > 0 && (
          <TableWrap>
            <thead>
              <tr>
                <th className={thCls}>Index no.</th>
                <th className={thCls}>Name</th>
                <th className={thCls}>Email</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {candidates.data.map((s) => (
                <tr key={s.id}>
                  <td className={`${tdCls} font-mono text-xs`}>{s.index_no}</td>
                  <td className={tdCls}>{s.full_name}</td>
                  <td className={tdCls}>{s.email ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </div>
      {canRegister && (
        <div>
          <h2 className="mb-3 text-lg font-semibold">Register students</h2>
          <StudentPicker
            exclude={candidates.data?.map((s) => s.id)}
            submitLabel="Register selected"
            pending={register.isPending}
            onSubmit={(ids) => register.mutate(ids)}
          />
          <div className="mt-2">
            <ErrorNotice error={register.error} />
          </div>
        </div>
      )}
    </div>
  )
}

/* --------------------------------- Markers --------------------------------- */

function MarkersTab({ exam }: { exam: Exam }) {
  const components = exam.components ?? []
  if (components.length === 0) return <Empty>Add components in the Structure tab first.</Empty>
  return (
    <div className="space-y-8">
      {components.map((c) => (
        <ComponentMarkers key={c.id} examId={exam.id} component={c} />
      ))}
    </div>
  )
}

function ComponentMarkers({ examId, component }: { examId: string; component: ExamComponent }) {
  const { hasPermission } = useAuth()
  const qc = useQueryClient()
  const canAssign = hasPermission('markers.assign')
  const canListUsers = hasPermission('users.view') || hasPermission('users.manage')
  const [userId, setUserId] = useState('')
  const [limit, setLimit] = useState(false)
  const [studentIds, setStudentIds] = useState<string[]>([])

  const users = useQuery({ queryKey: ['users'], queryFn: listUsers, enabled: canAssign && canListUsers })
  const candidates = useQuery({
    queryKey: ['exams', examId, 'candidates'],
    queryFn: () => listCandidates(examId),
    enabled: canAssign && limit,
  })

  const refresh = () => qc.invalidateQueries({ queryKey: ['exams', examId], exact: true })

  const assign = useMutation({
    mutationFn: () =>
      assignMarker(component.id, {
        user_id: userId.trim(),
        student_ids: limit ? studentIds : [],
      }),
    onSuccess: async () => {
      setUserId('')
      setLimit(false)
      setStudentIds([])
      await refresh()
    },
  })
  const remove = useMutation({ mutationFn: (id: string) => removeMarker(id), onSuccess: refresh })

  const markers = component.markers ?? []

  return (
    <section>
      <h3 className="mb-2 font-semibold">{component.name}</h3>
      {markers.length === 0 ? (
        <p className="mb-3 text-sm text-[var(--muted)]">No markers assigned.</p>
      ) : (
        <ul className="mb-3 divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm">
          {markers.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <div>
                <span className="font-medium">{m.user?.name ?? 'Unknown user'}</span>
                <span className="ml-2 text-xs text-[var(--muted)]">
                  {m.covers_all_students === false
                    ? `${m.students?.length ?? 0} students`
                    : 'All students'}
                </span>
              </div>
              {canAssign && (
                <button
                  type="button"
                  className={btnDanger}
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(m.id)}
                  aria-label={`Remove ${m.user?.name ?? 'marker'}`}
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <ErrorNotice error={remove.error} />

      {canAssign && (
        <form
          className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3"
          onSubmit={(e) => {
            e.preventDefault()
            assign.mutate()
          }}
        >
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-56 flex-1">
              <Field label="Marker" hint={canListUsers ? undefined : 'Enter the marker’s user ID.'}>
                {(id) =>
                  canListUsers ? (
                    <select id={id} className={inputCls} required value={userId} onChange={(e) => setUserId(e.target.value)}>
                      <option value="">Select user…</option>
                      {users.data?.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.email})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input id={id} className={inputCls} required value={userId} onChange={(e) => setUserId(e.target.value)} />
                  )
                }
              </Field>
            </div>
            <label className="flex items-center gap-2 pb-2 text-sm">
              <input type="checkbox" checked={limit} onChange={(e) => setLimit(e.target.checked)} />
              Limit to specific students
            </label>
            <button type="submit" className={btnPrimary} disabled={assign.isPending || !userId}>
              <UserPlus className="h-4 w-4" aria-hidden /> Assign
            </button>
          </div>

          {limit && (
            <ul className="mt-3 max-h-48 divide-y divide-[var(--border)] overflow-y-auto text-sm">
              {candidates.isLoading && <li className="py-2 text-[var(--muted)]">Loading candidates…</li>}
              {candidates.data?.map((s) => (
                <li key={s.id}>
                  <label className="flex cursor-pointer items-center gap-3 px-1 py-1.5 hover:bg-[var(--bg)]">
                    <input
                      type="checkbox"
                      checked={studentIds.includes(s.id)}
                      onChange={() =>
                        setStudentIds((prev) => (prev.includes(s.id) ? prev.filter((x) => x !== s.id) : [...prev, s.id]))
                      }
                    />
                    <span className="w-28 font-mono text-xs">{s.index_no}</span>
                    {s.full_name}
                  </label>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-2">
            <ErrorNotice error={assign.error} />
          </div>
        </form>
      )}
    </section>
  )
}