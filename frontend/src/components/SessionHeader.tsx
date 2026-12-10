import { BarChart3, CalendarClock, CalendarDays, Home, LogOut, Scissors, Tag, UserRoundPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSession } from '../auth/session'

export function SessionHeader({ username, role }: { username: string; role: string }) {
  const { logout } = useSession()

  const navClass =
    'inline-flex min-h-12 items-center gap-2 rounded-xl px-2 text-base font-semibold text-cobalt-deep transition-colors hover:bg-blue-50 lg:px-3'

  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200/80 bg-white/75 backdrop-blur-md">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-xl bg-linear-to-br from-cobalt to-cobalt-deep text-white shadow-sm"
          >
            <Scissors size={20} strokeWidth={2.25} />
          </span>
          <div className="hidden min-w-0 md:block">
            <p className="text-lg font-semibold tracking-tight text-ink">Turnos IA</p>
            <p className="truncate text-sm text-zinc-600">{username}</p>
          </div>
        </div>

        <nav aria-label="Secciones" className="flex items-center gap-1">
          <Link to="/" className={navClass} aria-label="Hoy">
            <Home size={18} aria-hidden="true" />
            <span className="hidden lg:inline">Hoy</span>
          </Link>
          {role === 'ADMIN' && (
            <>
              <Link to="/horario" className={navClass} aria-label="Horario">
                <CalendarDays size={18} aria-hidden="true" />
                <span className="hidden lg:inline">Horario</span>
              </Link>
              <Link to="/disponibilidad" className={navClass} aria-label="Disponibilidad">
                <CalendarClock size={18} aria-hidden="true" />
                <span className="hidden lg:inline">Disponibilidad</span>
              </Link>
              <Link to="/precios" className={navClass} aria-label="Precios">
                <Tag size={18} aria-hidden="true" />
                <span className="hidden lg:inline">Precios</span>
              </Link>
              <Link to="/resumen" className={navClass} aria-label="Resumen">
                <BarChart3 size={18} aria-hidden="true" />
                <span className="hidden lg:inline">Resumen</span>
              </Link>
              <Link to="/usuarios" className={navClass} aria-label="Usuarios">
                <UserRoundPlus size={18} aria-hidden="true" />
                <span className="hidden lg:inline">Usuarios</span>
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            aria-label="Salir"
            className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl border border-zinc-300 bg-white px-2 text-base font-semibold text-ink transition-colors hover:bg-zinc-100 lg:px-3"
          >
            <LogOut size={18} aria-hidden="true" />
            <span className="hidden lg:inline">Salir</span>
          </button>
        </nav>
      </div>
    </header>
  )
}
