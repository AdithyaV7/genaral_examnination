import axios from 'axios'
import { z } from 'zod'

const API = '/api/v1'

/** Prefix a path with the versioned API base. */
export const v1 = (path: string) => `${API}${path.startsWith('/') ? path : `/${path}`}`

/** Decimal columns may arrive as numbers or strings ("10.00"). */
export const numeric = z.union([z.number(), z.string()]).transform((v) => Number(v))
export const numericNullable = numeric.nullable().optional()

export const paginationMetaSchema = z
  .object({
    current_page: z.number(),
    last_page: z.number(),
    per_page: z.number(),
    total: z.number(),
  })
  .partial()

export type PaginationMeta = z.infer<typeof paginationMetaSchema>

export type Page<T> = { items: T[]; meta: PaginationMeta }

export function listOf<T extends z.ZodType>(item: T) {
  return z.object({ data: z.array(item), meta: paginationMetaSchema.optional() })
}

export function oneOf<T extends z.ZodType>(item: T) {
  return z.object({ data: item })
}

export const messageOk = z.unknown()

/** Extract a human-friendly message from an axios / validation error. */
export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; errors?: Record<string, string[]> }
      | undefined
    const first = data?.errors ? Object.values(data.errors).flat()[0] : undefined
    if (first) return first
    if (data?.message) return data.message
    if (error.response?.status === 403) return 'You do not have permission to do that.'
    if (error.response?.status === 404) return 'Not found.'
    if (!error.response) return 'Network error — is the API reachable?'
  }
  if (error instanceof Error) return error.message
  return 'Something went wrong.'
}
