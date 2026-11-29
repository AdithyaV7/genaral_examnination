import { z } from 'zod'
import { api } from '../lib/api'
import { listOf, oneOf, v1, type Page } from './common'

export const studentSchema = z.object({
  id: z.string(),
  index_no: z.string(),
  full_name: z.string(),
  email: z.string().nullish(),
  is_active: z.boolean().optional(),
})

export type Student = z.infer<typeof studentSchema>

export type StudentInput = {
  index_no: string
  full_name: string
  email?: string | null
  phone?: string | null
}

export async function listStudents(params: { q?: string; page?: number } = {}): Promise<Page<Student>> {
  const { data } = await api.get(v1('/students'), {
    params: { q: params.q || undefined, page: params.page },
  })
  const parsed = listOf(studentSchema).parse(data)
  return { items: parsed.data, meta: parsed.meta ?? {} }
}

export async function createStudent(input: StudentInput): Promise<Student> {
  const { data } = await api.post(v1('/students'), input)
  return oneOf(studentSchema).parse(data).data
}

export async function deleteStudent(id: string): Promise<void> {
  await api.delete(v1(`/students/${id}`))
}
