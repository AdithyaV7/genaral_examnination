import { z } from 'zod'
import { api } from '../lib/api'
import {
  componentSchema,
  markerAssignmentSchema,
  questionSchema,
  type ExamComponent,
  type MarkerAssignment,
} from './exams'
import { listOf, oneOf, v1 } from './common'
import { studentSchema } from './students'

/* ---- Marking tasks ---- */

export async function listMyMarkingTasks(): Promise<ExamComponent[]> {
  const { data } = await api.get(v1('/me/marking-tasks'))
  return listOf(componentSchema).parse(data).data
}

/* ---- Marks grid ---- */

const scoreSchema = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((v) => (v === null || v === undefined || v === '' ? null : Number(v)))

export const markSchema = z.object({
  id: z.string().optional(),
  question_id: z.string().nullish(),
  student_id: z.string().nullish(),
  score: scoreSchema,
  status: z.string().nullish(),
  locked: z.boolean().optional(),
})

export type Mark = z.infer<typeof markSchema>

export const gridSchema = z.object({
  component: z.object({
    id: z.string(),
    name: z.string(),
    marking_status: z.string(),
    exam_status: z.string(),
  }),
  questions: z.array(questionSchema),
  students: z.array(studentSchema),
  marks: z.array(markSchema),
})

export type MarksGrid = z.infer<typeof gridSchema>

export async function fetchGrid(componentId: string): Promise<MarksGrid> {
  const { data } = await api.get(v1(`/components/${componentId}/marks`))
  // Grid payload wraps marks/students in `data` (resource collections) — normalise.
  return gridSchema.parse({
    ...data,
    students: data.students?.data ?? data.students,
    marks: data.marks?.data ?? data.marks,
  })
}

export type MarkInput = { question_id: string; student_id: string; score: number | null }

export async function saveMarks(componentId: string, marks: MarkInput[], reason?: string) {
  const { data } = await api.put(v1(`/components/${componentId}/marks`), { marks, reason })
  return data
}

/* ---- Workflow ---- */

export async function submitComponent(componentId: string): Promise<ExamComponent> {
  const { data } = await api.post(v1(`/components/${componentId}/submit`))
  return oneOf(componentSchema).parse(data).data
}

export async function approveComponent(componentId: string): Promise<ExamComponent> {
  const { data } = await api.post(v1(`/components/${componentId}/approve`))
  return oneOf(componentSchema).parse(data).data
}

export async function returnComponent(componentId: string, reason: string): Promise<ExamComponent> {
  const { data } = await api.post(v1(`/components/${componentId}/return`), { reason })
  return oneOf(componentSchema).parse(data).data
}

/* ---- Markers ---- */

export async function listMarkers(componentId: string): Promise<MarkerAssignment[]> {
  const { data } = await api.get(v1(`/components/${componentId}/markers`))
  return listOf(markerAssignmentSchema).parse(data).data
}

export async function assignMarker(
  componentId: string,
  input: { user_id: string; student_ids?: string[] },
): Promise<MarkerAssignment> {
  const { data } = await api.post(v1(`/components/${componentId}/markers`), input)
  return oneOf(markerAssignmentSchema).parse(data).data
}

export async function removeMarker(assignmentId: string): Promise<void> {
  await api.delete(v1(`/marker-assignments/${assignmentId}`))
}
