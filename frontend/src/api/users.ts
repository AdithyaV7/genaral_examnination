import { z } from 'zod'
import { api, userSchema } from '../lib/api'
import { listOf, oneOf, v1 } from './common'

export { userSchema }
export type { User } from '../lib/api'

export async function listUsers(): Promise<z.infer<typeof userSchema>[]> {
  const { data } = await api.get(v1('/users'))
  return listOf(userSchema).parse(data).data
}

export async function createUser(input: {
  name: string
  email: string
  password: string
  roles?: string[]
}) {
  const { data } = await api.post(v1('/users'), input)
  return oneOf(userSchema).parse(data).data
}

export async function updateUserRoles(userId: string, roles: string[]) {
  const { data } = await api.put(v1(`/users/${userId}/roles`), { roles })
  return oneOf(userSchema).parse(data).data
}

export async function listRoles(): Promise<string[]> {
  const { data } = await api.get(v1('/roles'))
  return z.object({ data: z.array(z.string()) }).parse(data).data
}
