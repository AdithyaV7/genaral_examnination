import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './lib/auth'
import { AppLayout } from './layouts/AppLayout'
import { RequireAuth } from './components/RequireAuth'
import { RequirePermission } from './components/RequirePermission'
import { LoginPage } from './pages/LoginPage'
import { DashboardPage } from './pages/DashboardPage'
import { TermsPage } from './pages/TermsPage'
import { TermDetailPage } from './pages/TermDetailPage'
import { SubjectDetailPage } from './pages/SubjectDetailPage'
import { ExamDetailPage } from './pages/ExamDetailPage'
import { MarkingTasksPage } from './pages/MarkingTasksPage'
import { MarkingGridPage } from './pages/MarkingGridPage'
import { ModerationPage } from './pages/ModerationPage'
import { StudentsPage } from './pages/StudentsPage'
import { UsersPage } from './pages/UsersPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
})

function guard(anyOf: string[], page: ReactNode) {
  return <RequirePermission anyOf={anyOf}>{page}</RequirePermission>
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/login" element={<LoginPage />} />

            <Route
              element={
                <RequireAuth>
                  <AppLayout />
                </RequireAuth>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />

              <Route path="/terms" element={guard(['terms.manage', 'exams.view'], <TermsPage />)} />
              <Route path="/terms/:termId" element={guard(['terms.manage', 'exams.view'], <TermDetailPage />)} />
              <Route path="/subjects/:subjectId" element={guard(['subjects.manage', 'exams.view'], <SubjectDetailPage />)} />
              <Route path="/exams/:examId" element={guard(['exams.view', 'exams.manage'], <ExamDetailPage />)} />

              <Route path="/marking" element={guard(['marks.enter'], <MarkingTasksPage />)} />
              <Route
                path="/marking/:componentId"
                element={guard(['marks.enter', 'marks.view', 'marks.moderate'], <MarkingGridPage />)}
              />
              <Route path="/moderation" element={guard(['marks.moderate'], <ModerationPage />)} />

              <Route path="/students" element={guard(['students.view', 'students.manage'], <StudentsPage />)} />
              <Route path="/users" element={guard(['users.manage', 'users.view'], <UsersPage />)} />
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}
