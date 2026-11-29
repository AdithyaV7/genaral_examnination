import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { listMyMarkingTasks } from '../api/marks'
import { Empty, ErrorNotice, Loading, PageHeader, StatusBadge, TableWrap, btnPrimary, tdCls, thCls } from '../components/ui'

export function MarkingTasksPage() {
  const tasks = useQuery({ queryKey: ['marking-tasks'], queryFn: listMyMarkingTasks })

  return (
    <>
      <PageHeader title="My Marking" subtitle="Components assigned to you." />
      {tasks.isLoading && <Loading />}
      <ErrorNotice error={tasks.error} />
      {tasks.data && tasks.data.length === 0 && <Empty>You have no marking assignments.</Empty>}
      {tasks.data && tasks.data.length > 0 && (
        <TableWrap>
          <thead>
            <tr>
              <th className={thCls}>Component</th>
              <th className={thCls}>Type</th>
              <th className={thCls}>Questions</th>
              <th className={thCls}>Max marks</th>
              <th className={thCls}>Status</th>
              <th className={thCls} />
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {tasks.data.map((t) => {
              const questions = t.questions ?? []
              const max = t.max_marks ?? questions.reduce((s, q) => s + q.max_marks, 0)
              return (
                <tr key={t.id} className="hover:bg-[var(--bg)]">
                  <td className={tdCls}>
                    <Link to={`/marking/${t.id}`} className="font-medium text-[var(--accent)] hover:underline">
                      {t.name}
                    </Link>
                    {t.exam?.title && <p className="text-xs text-[var(--muted)]">{t.exam.title}</p>}
                  </td>
                  <td className={`${tdCls} capitalize`}>{t.type}</td>
                  <td className={tdCls}>{questions.length}</td>
                  <td className={tdCls}>{max}</td>
                  <td className={tdCls}>
                    <StatusBadge status={t.marking_status} />
                  </td>
                  <td className={`${tdCls} text-right`}>
                    <Link to={`/marking/${t.id}`} className={btnPrimary}>
                      Open grid
                    </Link>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </TableWrap>
      )}
    </>
  )
}
