import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../lib/auth'

type Props = {
  /** User needs at least one of these permissions. */
  anyOf: string[]
  children: ReactNode
}

export function RequirePermission({ anyOf, children }: Props) {
  const { hasPermission } = useAuth()

  if (!anyOf.some(hasPermission)) {
    return (
      <div className="mx-auto mt-16 max-w-md text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-[var(--danger)]" aria-hidden />
        <h1 className="mt-3 text-xl font-semibold">Access denied</h1>
        <p className="mt-1 text-[var(--muted)]">
          You don&apos;t have permission to view this page.
        </p>
        <Link to="/dashboard" className="mt-4 inline-block text-[var(--accent)] underline">
          Back to dashboard
        </Link>
      </div>
    )
  }

  return <>{children}</>
}
