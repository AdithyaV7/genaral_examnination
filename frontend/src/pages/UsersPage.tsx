import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus } from 'lucide-react'
import { createUser, listRoles, listUsers, updateUserRoles, type User } from '../api/users'
import { useAuth } from '../lib/auth'
import {
  Empty,
  ErrorNotice,
  Field,
  FormPanel,
  Loading,
  PageHeader,
  TableWrap,
  btnPrimary,
  btnSecondary,
  inputCls,
  tdCls,
  thCls,
} from '../components/ui'

export function UsersPage() {
  const { hasPermission } = useAuth()
  const qc = useQueryClient()
  const canCreate = hasPermission('users.manage')
  const canAssign = hasPermission('roles.manage')
  const canListRoles = canAssign || canCreate
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '', roles: [] as string[] })
  const [editing, setEditing] = useState<string | null>(null)

  const users = useQuery({ queryKey: ['users'], queryFn: listUsers })
  const roles = useQuery({ queryKey: ['roles'], queryFn: listRoles, enabled: canListRoles })

  const create = useMutation({
    mutationFn: () =>
      createUser({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        roles: form.roles,
      }),
    onSuccess: async () => {
      setForm({ name: '', email: '', password: '', roles: [] })
      setShowForm(false)
      await qc.invalidateQueries({ queryKey: ['users'] })
    },
  })

  const toggleRole = (role: string) =>
    setForm((f) => ({
      ...f,
      roles: f.roles.includes(role) ? f.roles.filter((r) => r !== role) : [...f.roles, role],
    }))

  return (
    <>
      <PageHeader
        title="Users"
        subtitle="Accounts and role assignments."
        actions={
          canCreate && (
            <button type="button" className={showForm ? btnSecondary : btnPrimary} onClick={() => setShowForm((s) => !s)}>
              <Plus className="h-4 w-4" aria-hidden />
              {showForm ? 'Cancel' : 'New user'}
            </button>
          )
        }
      />

      {showForm && canCreate && (
        <FormPanel title="Create user" onSubmit={() => create.mutate()}>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Name">
              {(id) => <input id={id} className={inputCls} required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />}
            </Field>
            <Field label="Email">
              {(id) => <input id={id} type="email" autoComplete="off" className={inputCls} required value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />}
            </Field>
            <Field label="Password" hint="At least 8 characters.">
              {(id) => <input id={id} type="password" autoComplete="new-password" minLength={8} className={inputCls} required value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />}
            </Field>
          </div>
          {roles.data && roles.data.length > 0 && (
            <fieldset className="mt-3">
              <legend className="mb-1 text-sm font-medium">Roles</legend>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {roles.data.map((r) => (
                  <label key={r} className="flex items-center gap-1.5">
                    <input type="checkbox" checked={form.roles.includes(r)} onChange={() => toggleRole(r)} />
                    {r}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <div className="mt-3 flex items-center gap-3">
            <button type="submit" className={btnPrimary} disabled={create.isPending}>
              {create.isPending ? 'Creating…' : 'Create user'}
            </button>
            <ErrorNotice error={create.error} />
          </div>
        </FormPanel>
      )}

      {users.isLoading && <Loading />}
      <ErrorNotice error={users.error} />
      {users.data && users.data.length === 0 && <Empty>No users.</Empty>}
      {users.data && users.data.length > 0 && (
        <TableWrap>
          <thead>
            <tr>
              <th className={thCls}>Name</th>
              <th className={thCls}>Email</th>
              <th className={thCls}>Roles</th>
              {canAssign && <th className={thCls} />}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {users.data.map((u) => (
              <UserRow
                key={u.id}
                user={u}
                allRoles={roles.data ?? []}
                canAssign={canAssign}
                editing={editing === u.id}
                onEdit={() => setEditing(editing === u.id ? null : u.id)}
                onDone={() => setEditing(null)}
              />
            ))}
          </tbody>
        </TableWrap>
      )}
    </>
  )
}

function UserRow({
  user,
  allRoles,
  canAssign,
  editing,
  onEdit,
  onDone,
}: {
  user: User
  allRoles: string[]
  canAssign: boolean
  editing: boolean
  onEdit: () => void
  onDone: () => void
}) {
  const qc = useQueryClient()
  const [selected, setSelected] = useState<string[]>(user.roles ?? [])

  const save = useMutation({
    mutationFn: () => updateUserRoles(user.id, selected),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['users'] })
      onDone()
    },
  })

  return (
    <>
      <tr className="hover:bg-[var(--bg)]">
        <td className={`${tdCls} font-medium`}>{user.name}</td>
        <td className={tdCls}>{user.email}</td>
        <td className={tdCls}>{(user.roles ?? []).join(', ') || '—'}</td>
        {canAssign && (
          <td className={`${tdCls} text-right`}>
            <button
              type="button"
              className={btnSecondary}
              onClick={() => {
                setSelected(user.roles ?? [])
                onEdit()
              }}
            >
              <Pencil className="h-4 w-4" aria-hidden /> Roles
            </button>
          </td>
        )}
      </tr>
      {editing && canAssign && (
        <tr className="bg-[var(--bg)]">
          <td colSpan={4} className="px-3 py-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              {allRoles.map((r) => (
                <label key={r} className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={selected.includes(r)}
                    onChange={() =>
                      setSelected((prev) => (prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]))
                    }
                  />
                  {r}
                </label>
              ))}
              <button type="button" className={btnPrimary} disabled={save.isPending} onClick={() => save.mutate()}>
                {save.isPending ? 'Saving…' : 'Save roles'}
              </button>
              <button type="button" className={btnSecondary} onClick={onDone}>
                Cancel
              </button>
            </div>
            <div className="mt-2">
              <ErrorNotice error={save.error} />
            </div>
          </td>
        </tr>
      )}
    </>
  )
}
