import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Check, Undo2 } from 'lucide-react'
import { getExam, listExamTypes } from '../api/exams'
import { approveComponent, returnComponent } from '../api/marks'
import { listSubjects } from '../api/subjects'
import { listTerms } from '../api/terms'
import {
  Empty,
  ErrorNotice,
  Field,
  Loading,
  PageHeader,
  StatusBadge,
  TableWrap,
  btnPrimary,
  btnSecondary,
  inputCls,
  tdCls,
  thCls,
} from '../components/ui'

/**
 * Placeholder moderation workspace. There is no "all submitted components" endpoint yet,
 * so moderators drill down Term → Subject → Exam and act on submitted components.
 */
export function ModerationPage() {
  const [termId, setTermId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [examId, setExamId] = useState('')

  const terms = useQuery({ queryKey: ['terms'], queryFn: listTerms })
  const subjects = useQuery({
    queryKey: ['terms', termId, 'subjects'],
    queryFn: () => listSubjects(termId),
    enabled: Boolean(termId),
  })
  const types = useQuery({
    queryKey: ['subjects', subjectId, 'exam-types'],
    queryFn: () => listExamTypes(subjectId),
    enabled: Boolean(subjectId),
  })

  const exams = (types.data ?? []).flatMap((t) => (t.exams ?? []).map((e) => ({ ...e, typeName: t.name })))

  return (
    <>
      <PageHeader
        title="Moderation"
        subtitle="Review components submitted by markers. Pick an exam to approve or return its components."
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Field label="Term">
          {(id) => (
            <select
              id={id}
              className={inputCls}
              value={termId}
              onChange={(e) => {
                setTermId(e.target.value)
                setSubjectId('')
                setExamId('')
              }}
            >
              <option value="">Select term…</option>
              {terms.data?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Subject">
          {(id) => (
            <select
              id={id}
              className={inputCls}
              value={subjectId}
              disabled={!termId}
              onChange={(e) => {
                setSubjectId(e.target.value)
                setExamId('')
              }}
            >
              <option value="">Select subject…</option>
              {subjects.data?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Exam">
          {(id) => (
            <select id={id} className={inputCls} value={examId} disabled={!subjectId} onChange={(e) => setExamId(e.target.value)}>
              <option value="">Select exam…</option>
              {exams.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.title} ({x.typeName} · {x.status})
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <div className="mb-4 space-y-2">
        <ErrorNotice error={terms.error} />
        <ErrorNotice error={subjects.error} />
        <ErrorNotice error={types.error} />
      </div>

      {examId ? <ExamModeration examId={examId} /> : <Empty>Select an exam to see its components.</Empty>}
    </>
  )
}

function ExamModeration({ examId }: { examId: string }) {
  const qc = useQueryClient()
  const exam = useQuery({ queryKey: ['exams', examId], queryFn: () => getExam(examId) })
  const refresh = () => qc.invalidateQueries({ queryKey: ['exams', examId] })

  const approve = useMutation({ mutationFn: (id: string) => approveComponent(id), onSuccess: refresh })
  const sendBack = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => returnComponent(id, reason),
    onSuccess: refresh,
  })

  const busy = approve.isPending || sendBack.isPending

  const onReturn = (id: string, name: string) => {
    const reason = window.prompt(`Reason for returning "${name}" for correction:`)
    if (reason && reason.trim()) sendBack.mutate({ id, reason: reason.trim() })
  }

  const components = exam.data?.components ?? []

  return (
    <>
      {exam.isLoading && <Loading />}
      <div className="mb-3 space-y-2">
        <ErrorNotice error={exam.error} />
        <ErrorNotice error={approve.error} />
        <ErrorNotice error={sendBack.error} />
      </div>
      {exam.data && (
        <p className="mb-3 flex items-center gap-2 text-sm">
          <Link to={`/exams/${exam.data.id}`} className="font-medium text-[var(--accent)] hover:underline">
            {exam.data.title}
          </Link>
          <StatusBadge status={exam.data.status} />
        </p>
      )}
      {exam.data && components.length === 0 && <Empty>This exam has no components.</Empty>}
      {components.length > 0 && (
        <TableWrap>
          <thead>
            <tr>
              <th className={thCls}>Component</th>
              <th className={thCls}>Status</th>
              <th className={thCls}>Markers</th>
              <th className={thCls} />
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {components.map((c) => (
              <tr key={c.id}>
                <td className={tdCls}>
                  <span className="font-medium">{c.name}</span>
                  <span className="ml-2 text-xs capitalize text-[var(--muted)]">{c.type}</span>
                </td>
                <td className={tdCls}>
                  <StatusBadge status={c.marking_status} />
                </td>
                <td className={tdCls}>{(c.markers ?? []).map((m) => m.user?.name).filter(Boolean).join(', ') || '—'}</td>
                <td className={`${tdCls} text-right`}>
                  <div className="flex justify-end gap-2">
                    <Link to={`/marking/${c.id}`} className={btnSecondary}>
                      View marks
                    </Link>
                    {c.marking_status === 'submitted' && (
                      <>
                        <button type="button" className={btnPrimary} disabled={busy} onClick={() => approve.mutate(c.id)}>
                          <Check className="h-4 w-4" aria-hidden /> Approve
                        </button>
                        <button type="button" className={btnSecondary} disabled={busy} onClick={() => onReturn(c.id, c.name)}>
                          <Undo2 className="h-4 w-4" aria-hidden /> Return
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </>
  )
}
