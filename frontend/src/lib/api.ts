import axios from 'axios'
import { z } from 'zod'

const apiBase = import.meta.env.VITE_API_URL ?? ''

export const api = axios.create({
  baseURL: apiBase,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
})

export const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  roles: z.array(z.string()).optional(),
  permissions: z.array(z.string()).optional(),
  two_factor_enabled: z.boolean().optional(),
  email_verified_at: z.string().nullable().optional(),
})

export type User = z.infer<typeof userSchema>

export async function ensureCsrfCookie(): Promise<void> {
  await api.get('/sanctum/csrf-cookie')
}

export async function login(email: string, password: string, remember = false) {
  await ensureCsrfCookie()
  const { data } = await api.post('/api/v1/auth/login', { email, password, remember })
  return {
    user: userSchema.parse(data.user),
    twoFactor: Boolean(data.two_factor),
    twoFactorRequired: Boolean(data.two_factor_required),
  }
}

export async function logout(): Promise<void> {
  await api.post('/api/v1/auth/logout')
}

export async function fetchMe(): Promise<User> {
  const { data } = await api.get('/api/v1/auth/me')
  return userSchema.parse(data.data ?? data)
}

export async function fetchHealth(): Promise<{ status: string }> {
  const { data } = await api.get('/api/v1/health')
  return data
}
