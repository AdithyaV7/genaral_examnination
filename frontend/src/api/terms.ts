import { z } from 'zod'
import { api } from '../lib/api'
import { listOf, oneOf, v1 } from './common'

export const termSchema = z.object({
  id: z.string(),
  name: z.string(),
  code: z.string(),
  starts_on: z.string().nullish(),
  ends_on: z.string().nullish(),
  status: z.string(),
  subjects_count: z.number().optional(),
})

export type Term = z.infer<typeof termSchema>

export type TermInput = {
  name: string
  code: string
  starts_on?: string | null
  ends_on?: string | null
  status?: 'draft' | 'active' | 'closed'
}

export async function listTerms(): Promise<Term[]> {
  const { data } = await api.get(v1('/terms'))
  return listOf(termSchema).parse(data).data
}

export async function getTerm(termId: string): Promise<Term> {
  const { data } = await api.get(v1(`/terms/${termId}`))
  return oneOf(termSchema).parse(data).data
}

export async function createTerm(input: TermInput): Promise<Term> {
  const { data } = await api.post(v1('/terms'), input)
  return oneOf(termSchema).parse(data).data
}
