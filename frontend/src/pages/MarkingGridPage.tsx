import { useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { CheckCircle2, Save, Send } from 'lucide-react'
import { fetchGrid, saveMarks, submitComponent, type MarkInput } from '../api/marks'
import { useAuth } from '../lib/auth'
import { ErrorNotice, Loading, PageHeader, StatusBadge, btnPrimary, btnSecondary } from '../components/ui'

const cellKey = (studentId: string, questionId: string) => `${studentId}:${questionId}`

export function MarkingGridPage() {
  const { componentId = '' } = useParams()
  const { hasPermission } = useAuth()
  const qc = useQueryClient()
  const tableRef = useRef<HTMLTableElement>(null)
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [savedAt, setSavedAt] = useState<Date | null>(null)

  const gridKey = useMemo(() => ['components', componentId, 'grid'], [componentId])
  const grid = useQuery({ queryKey: gridKey, queryFn: () => fetchGrid(componentId) })

  const serverScores = useMemo(() => {
    const map = new Map<string, { score: number | null; locked: boolean }>()
    for (const m of grid.data?.marks ?? []) {
      if (m.student_id && m.question_id) {
        map.set(cellKey(m.student_id, m.question_id), { score: m.score, locked: Boolean(m.locked) })
      }
    }
    return map
  }, [grid.data])

  const data = grid.data
  const editable =
    hasPermission('marks.enter') &&
    data !== undefined &&
    (data.component.marking_status === 'returned' ||
      (data.component.exam_status === 'marking' &&
        ['in_progress', 'pending'].includes(data.component.marking_status)))

  const displayValue = (studentId: string, questionId: string): string => {
    const key = cellKey(studentId, questionId)
    if (key in edits) return edits[key]
    const score = serverScores.get(key)?.score
    return score === null || score === undefined ? '' : String(score)
  }

  const maxFor = (questionId: string) => data?.questions.find((q) => q.id === questionId)?.max_marks ?? 0

  const invalidCells = useMemo(() => {
    const bad = new Set<string>()
    for (const [key, raw] of Object.entries(edits)) {
      if (raw.trim() === '') continue
      const value = Number(raw)
      const qid = key.split(':')[1]
      const max = data?.questions.find((q) => q.id === qid)?.max_marks ?? 0
      if (Number.isNaN(value) || value < 0 || value > max) bad.add(key)
    }
    return bad
  }, [edits, data])

  const dirtyCount = Object.keys(edits).length

  const save = useMutation({
    mutationFn: async () => {
      if (dirtyCount > 0) await saveMarks(componentId, toPayload(edits), 'Mark entry')
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: gridKey })
      setEdits({})
      setSavedAt(new Date())
    },
  })

  const submit = useMutation({
    mutationFn: async () => {
      if (dirtyCount > 0) await saveMarks(componentId, toPayload(edits), 'Mark entry')
      await submitComponent(componentId)
    },
    onSuccess: async () => {
      setEdits({})
      await Promise.all([
        qc.invalidateQueries({ queryKey: gridKey }),
        qc.invalidateQueries({ queryKey: ['marking-tasks'] }),
      ])
    },
  })

  const studentTotal = (studentId: string) =>
    (data?.questions ?? []).reduce((sum, q) => {
      const raw = displayValue(studentId, q.id)
      const n = raw === '' ? 0 : Number(raw)
      return sum + (Number.isNaN(n) ? 0 : n)
    }, 0)

  const maxTotal = (data?.questions ?? []).reduce((s, q) => s + q.max_marks, 0)

  const focusCell = (row: number, col: number) => {
    const el = tableRef.current?.querySelector<HTMLInputElement>(`[data-cell="${row}-${col}"]`)
    el?.focus()
    el?.select()
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, row: number, col: number) => {
    const moves: Record<string, [number, number]> = {
      Enter: [1, 0],
      ArrowDown: [1, 0],
      ArrowUp: [-1, 0],
    }
    const move = moves[e.key]
    if (move) {
      e.preventDefault()
      focusCell(row + move[0], col + move[1])
    }
  }

  const onSubmit = () => {
    if (invalidCells.size > 0) return
    if (window.confirm('Submit these marks for moderation? You will not be able to edit them afterwards.')) {
      submit.mutate()
    }
  }

  return (
    <>
      <PageHeader
        back={{ to: '/marking', label: 'My Marking' }}
        title={data?.component.name ?? 'Marking'}
        subtitle={
          data && (
            <span className="inline-flex flex-wrap items-center gap-2">
              <StatusBadge status={data.component.marking_status} />
              <span>
                {data.students.length} students · {data.questions.length} questions · {maxTotal} marks
              </span>
            </span>
          )
        }
        actions={
          editable && (
            <>
              <button
                type="button"
                className={btnSecondary}
                disabled={dirtyCount === 0 || invalidCells.size > 0 || save.isPending || submit.isPending}
                onClick={() => save.mutate()}
              >
                <Save className="h-4 w-4" aria-hidden />
                {save.isPending ? 'Saving…' : `Save draft${dirtyCount ? ` (${dirtyCount})` : ''}`}
              </button>
              <button
                type="button"
                className={btnPrimary}
                disabled={invalidCells.size > 0 || save.isPending || submit.isPending}
                onClick={onSubmit}
              >
                <Send className="h-4 w-4" aria-hidden />
                {submit.isPending ? 'Submitting…' : 'Submit'}
              </button>
            </>
          )
        }
      />

      {grid.isLoading && <Loading />}
      <div className="mb-3 space-y-2">
        <ErrorNotice error={grid.error} />
        <ErrorNotice error={save.error} />
        <ErrorNotice error={submit.error} />
        {invalidCells.size > 0 && (
          <p role="alert" className="text-sm text-[var(--danger)]">
            {invalidCells.size} score{invalidCells.size > 1 ? 's are' : ' is'} invalid — scores must be between 0 and the question maximum.
          </p>
        )}
        {savedAt && dirtyCount === 0 && (
          <p className="inline-flex items-center gap-1.5 text-sm text-emerald-700">
            <CheckCircle2 className="h-4 w-4" aria-hidden /> Draft saved at {savedAt.toLocaleTimeString()}
          </p>
        )}
        {data && !editable && (
          <p className="text-sm text-[var(--muted)]">
            This component is read-only
            {data.component.marking_status === 'submitted' ? ' — marks are submitted for moderation.' : '.'}
          </p>
        )}
      </div>

      {data && data.students.length === 0 && (
        <p className="text-[var(--muted)]">No students are assigned to you for this component.</p>
      )}

      {data && data.students.length > 0 && (
        <div className="overflow-auto rounded-lg border border-[var(--border)] bg-[var(--surface)]">
          <table ref={tableRef} className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-[var(--bg)]">
                <th className="sticky left-0 z-10 min-w-56 bg-[var(--bg)] px-3 py-2 text-left font-semibold">Student</th>
                {data.questions.map((q) => (
                  <th key={q.id} className="min-w-20 px-2 py-2 text-center font-semibold">
                    <div>{q.label || `Q${q.number}`}</div>
                    <div className="text-xs font-normal text-[var(--muted)]">/ {q.max_marks}</div>
                  </th>
                ))}
                <th className="min-w-20 px-3 py-2 text-center font-semibold">
                  <div>Total</div>
                  <div className="text-xs font-normal text-[var(--muted)]">/ {maxTotal}</div>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.students.map((s, row) => (
                <tr key={s.id} className="border-t border-[var(--border)]">
                  <th scope="row" className="sticky left-0 bg-[var(--surface)] px-3 py-1.5 text-left font-normal">
                    <span className="mr-2 font-mono text-xs text-[var(--muted)]">{s.index_no}</span>
                    {s.full_name}
                  </th>
                  {data.questions.map((q, col) => {
                    const key = cellKey(s.id, q.id)
                    const locked = serverScores.get(key)?.locked ?? false
                    const invalid = invalidCells.has(key)
                    return (
                      <td key={q.id} className="px-1.5 py-1">
                        <input
                          data-cell={`${row}-${col}`}
                          inputMode="decimal"
                          disabled={!editable || locked}
                          aria-label={`${s.full_name} ${q.label || `Q${q.number}`}`}
                          aria-invalid={invalid}
                          value={displayValue(s.id, q.id)}
                          max={maxFor(q.id)}
                          onChange={(e) => setEdits((prev) => ({ ...prev, [key]: e.target.value }))}
                          onKeyDown={(e) => onKeyDown(e, row, col)}
                          className={`w-full rounded-md border px-2 py-1 text-center outline-none focus:border-[var(--accent)] disabled:bg-[var(--bg)] ${
                            invalid
                              ? 'border-[var(--danger)] bg-red-50'
                              : key in edits
                                ? 'border-amber-400 bg-amber-50'
                                : 'border-[var(--border)]'
                          }`}
                        />
                      </td>
                    )
                  })}
                  <td className="px-3 py-1 text-center font-medium tabular-nums">{studentTotal(s.id)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

function toPayload(edits: Record<string, string>): MarkInput[] {
  return Object.entries(edits).map(([key, raw]) => {
    const [student_id, question_id] = key.split(':')
    return { student_id, question_id, score: raw.trim() === '' ? null : Number(raw) }
  })
}
