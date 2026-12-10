import { Navigate, Outlet } from 'react-router-dom'
import { useSession } from '../auth/session'
import { SessionHeader } from './SessionHeader'

export function RequireSession() {
  const { session } = useSession()

  if (session.status === 'loading') {
    return (
      <main className="aurora flex min-h-screen items-center justify-center p-6">
        <p role="status" className="text-lg font-medium text-ink">
          Cargando…
        </p>
      </main>
    )
  }

  if (session.status === 'anonymous') return <Navigate to="/login" replace />

  return (
    <div className="min-h-screen bg-zinc-50">
      <SessionHeader username={session.user.username} role={session.user.role} />
      <div className="lg:pl-64">
        <Outlet />
      </div>
    </div>
  )
}
