import { z } from 'zod'
import { api } from '../lib/api'
import { listOf, numeric, numericNullable, oneOf, v1 } from './common'
import { studentSchema, type Student } from './students'
import { userSchema } from '../lib/api'

export const questionSchema = z.object({
  id: z.string(),
  number: z.number(),
  max_marks: numeric,
  label: z.string().nullish(),
})

export type Question = z.infer<typeof questionSchema>

export const markerAssignmentSchema = z.object({
  id: z.string(),
  user: userSchema.partial().nullish(),
  covers_all_students: z.boolean().optional(),
  students: z.array(studentSchema).optional(),
})

export type MarkerAssignment = z.infer<typeof markerAssignmentSchema>

export const componentSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  sort_order: z.number().nullish(),
  marking_status: z.string(),
  max_marks: numericNullable,
  questions: z.array(questionSchema).optional(),
  markers: z.array(markerAssignmentSchema).optional(),
  // Present on some payloads (e.g. marking tasks) — optional to stay tolerant.
  exam: z
    .object({
      id: z.string().optional(),
      title: z.string().optional(),
    })
    .nullish(),
})

export type ExamComponent = z.infer<typeof componentSchema>

export const examTypeBaseSchema = z.object({
  id: z.string(),
  name: z.string(),
  weight_percent: numericNullable,
  requires_registration: z.boolean().optional(),
})

export const examSchema = z.object({
  id: z.string(),
  title: z.string(),
  held_on: z.string().nullish(),
  status: z.string(),
  initiated_at: z.string().nullish(),
  published_at: z.string().nullish(),
  exam_type: examTypeBaseSchema.nullish(),
  components: z.array(componentSchema).optional(),
  candidates_count: z.number().optional(),
})

export type Exam = z.infer<typeof examSchema>

export const examTypeSchema = examTypeBaseSchema.extend({
  exams: z.array(examSchema).optional(),
})

export type ExamType = z.infer<typeof examTypeSchema>

export type ComponentType = 'mcq' | 'essay' | 'structured' | 'practical' | 'other'
export const COMPONENT_TYPES: ComponentType[] = ['mcq', 'essay', 'structured', 'practical', 'other']

/* ---- Exam types (scoped to a subject) ---- */

export async function listExamTypes(subjectId: string): Promise<ExamType[]> {
  const { data } = await api.get(v1(`/subjects/${subjectId}/exam-types`))
  return listOf(examTypeSchema).parse(data).data
}

export async function createExamType(
  subjectId: string,
  input: { name: string; weight_percent?: number | null; requires_registration?: boolean },
): Promise<ExamType> {
  const { data } = await api.post(v1(`/subjects/${subjectId}/exam-types`), input)
  return oneOf(examTypeSchema).parse(data).data
}

/* ---- Exams ---- */

export async function createExam(
  examTypeId: string,
  input: { title: string; held_on?: string | null },
): Promise<Exam> {
  const { data } = await api.post(v1(`/exam-types/${examTypeId}/exams`), input)
  return oneOf(examSchema).parse(data).data
}

export async function getExam(examId: string): Promise<Exam> {
  const { data } = await api.get(v1(`/exams/${examId}`))
  return oneOf(examSchema).parse(data).data
}

export async function listCandidates(examId: string): Promise<Student[]> {
  const { data } = await api.get(v1(`/exams/${examId}/candidates`))
  return listOf(studentSchema).parse(data).data
}

export async function registerCandidates(examId: string, studentIds: string[]): Promise<Student[]> {
  const { data } = await api.post(v1(`/exams/${examId}/registrations`), { student_ids: studentIds })
  return listOf(studentSchema).parse(data).data
}

export type WorkflowAction = 'initiate' | 'open-marking' | 'publish'

export async function runExamWorkflow(examId: string, action: WorkflowAction): Promise<Exam> {
  const { data } = await api.post(v1(`/exams/${examId}/${action}`))
  return oneOf(examSchema).parse(data).data
}

/* ---- Components & questions ---- */

export async function listComponents(examId: string): Promise<ExamComponent[]> {
  const { data } = await api.get(v1(`/exams/${examId}/components`))
  return listOf(componentSchema).parse(data).data
}

export async function createComponent(
  examId: string,
  input: { name: string; type: ComponentType; sort_order?: number | null },
): Promise<ExamComponent> {
  const { data } = await api.post(v1(`/exams/${examId}/components`), input)
  return oneOf(componentSchema).parse(data).data
}

export async function deleteComponent(componentId: string): Promise<void> {
  await api.delete(v1(`/components/${componentId}`))
}

export async function bulkCreateQuestions(
  componentId: string,
  input: { count: number; max_marks: number; start_number?: number; label_prefix?: string },
): Promise<Question[]> {
  const { data } = await api.post(v1(`/components/${componentId}/questions/bulk`), input)
  return listOf(questionSchema).parse(data).data
}
