import { z } from 'zod'
import { api } from '../lib/api'
import { listOf, oneOf, v1 } from './common'
import { examTypeSchema } from './exams'
import { studentSchema, type Student } from './students'

export const subjectSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullish(),
  term_id: z.string().nullish(),
  exam_types: z.array(examTypeSchema).optional(),
  students_count: z.number().optional(),
})

export type Subject = z.infer<typeof subjectSchema>

export async function listSubjects(termId: string): Promise<Subject[]> {
  const { data } = await api.get(v1(`/terms/${termId}/subjects`))
  return listOf(subjectSchema).parse(data).data
}

export async function createSubject(
  termId: string,
  input: { code: string; name: string; description?: string | null },
): Promise<Subject> {
  const { data } = await api.post(v1(`/terms/${termId}/subjects`), input)
  return oneOf(subjectSchema).parse(data).data
}

export async function getSubject(subjectId: string): Promise<Subject> {
  const { data } = await api.get(v1(`/subjects/${subjectId}`))
  return oneOf(subjectSchema).parse(data).data
}

export async function listEnrolments(subjectId: string): Promise<Student[]> {
  const { data } = await api.get(v1(`/subjects/${subjectId}/enrolments`))
  return listOf(studentSchema).parse(data).data
}

export async function enrolStudents(subjectId: string, studentIds: string[]): Promise<Student[]> {
  const { data } = await api.post(v1(`/subjects/${subjectId}/enrolments`), { student_ids: studentIds })
  return listOf(studentSchema).parse(data).data
}

export async function unenrolStudent(subjectId: string, studentId: string): Promise<void> {
  await api.delete(v1(`/subjects/${subjectId}/enrolments/${studentId}`))
}
