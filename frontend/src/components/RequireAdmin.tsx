import { Navigate, Outlet } from 'react-router-dom'
import { useSession } from '../auth/session'

/** Solo la dueña (rol ADMIN) entra a las páginas de gestión. */
export function RequireAdmin() {
  const { session } = useSession()

  if (session.status !== 'authenticated') return <Navigate to="/login" replace />
  if (session.user.role !== 'ADMIN') return <Navigate to="/" replace />

  return <Outlet />
}
