import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

type FormValues = z.infer<typeof schema>

export function LoginPage() {
  const { user, login, loading } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />
  }

  const onSubmit = handleSubmit(async (values) => {
    setError(null)
    try {
      await login(values.email, values.password)
    } catch {
      setError('Invalid credentials or account locked.')
    }
  })

  return (
    <main className="min-h-screen grid place-items-center px-4">
      <section className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 shadow-[var(--shadow)]">
        <p className="text-sm uppercase tracking-[0.2em] text-[var(--accent)]">Exam System</p>
        <h1 className="mt-2 text-3xl font-semibold text-[var(--ink)]">Sign in</h1>
        <p className="mt-2 text-[var(--muted)]">
          Secure access for examiners, officers, and administrators.
        </p>

        <form className="mt-8 space-y-4" onSubmit={onSubmit} noValidate>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Email</span>
            <input
              type="email"
              autoComplete="username"
              className="w-full rounded-xl border border-[var(--border)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
              {...register('email')}
            />
            {errors.email && <p className="mt-1 text-sm text-[var(--danger)]">{errors.email.message}</p>}
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium">Password</span>
            <input
              type="password"
              autoComplete="current-password"
              className="w-full rounded-xl border border-[var(--border)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
              {...register('password')}
            />
            {errors.password && (
              <p className="mt-1 text-sm text-[var(--danger)]">{errors.password.message}</p>
            )}
          </label>

          {error && <p className="text-sm text-[var(--danger)]">{error}</p>}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 font-medium text-white transition hover:bg-[var(--accent-strong)] disabled:opacity-60"
          >
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </section>
    </main>
  )
}
