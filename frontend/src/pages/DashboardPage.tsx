import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { listMyMarkingTasks } from '../api/marks'
import { useAuth } from '../lib/auth'
import { Empty, ErrorNotice, Loading, PageHeader, StatusBadge } from '../components/ui'

export function DashboardPage() {
  const { user, hasPermission } = useAuth()
  const canMark = hasPermission('marks.enter')

  const tasks = useQuery({
    queryKey: ['marking-tasks'],
    queryFn: listMyMarkingTasks,
    enabled: canMark,
  })

  const open = (tasks.data ?? []).filter((t) => ['in_progress', 'returned'].includes(t.marking_status))

  return (
    <>
      <PageHeader
        title={`Welcome, ${user?.name ?? ''}`}
        subtitle={(user?.roles ?? []).join(', ') || 'No roles assigned'}
      />

      {canMark ? (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Marking tasks</h2>
            <Link to="/marking" className="inline-flex items-center gap-1 text-sm text-[var(--accent)]">
              All tasks <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          {tasks.isLoading && <Loading />}
          <ErrorNotice error={tasks.error} />
          {tasks.data && open.length === 0 && <Empty>Nothing waiting for you right now.</Empty>}
          {open.length > 0 && (
            <ul className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)]">
              {open.map((task) => (
                <li key={task.id}>
                  <Link
                    to={`/marking/${task.id}`}
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--bg)]"
                  >
                    <span className="font-medium">{task.name}</span>
                    <StatusBadge status={task.marking_status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <p className="text-[var(--muted)]">Use the navigation on the left to get started.</p>
      )}
    </>
  )
}
