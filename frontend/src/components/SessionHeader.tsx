import { BarChart3, CalendarClock, CalendarDays, Home, LogOut, Scissors, Tag, UserRoundPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSession } from '../auth/session'

const mobileLinkClass =
  'inline-flex min-h-12 items-center gap-2 rounded-xl px-2 text-base font-semibold text-cobalt-deep transition-colors hover:bg-blue-50'

/**
 * Navegación: barra lateral fija a la izquierda en pantallas grandes (lg+) y
 * barra superior compacta de íconos en celulares/tablets.
 */
export function SessionHeader({ username, role }: { username: string; role: string }) {
  const { logout } = useSession()

  const items = [
    { to: '/', label: 'Hoy', icon: Home },
    ...(role === 'ADMIN'
      ? [
          { to: '/horario', label: 'Horario', icon: CalendarDays },
          { to: '/disponibilidad', label: 'Disponibilidad', icon: CalendarClock },
          { to: '/precios', label: 'Precios', icon: Tag },
          { to: '/resumen', label: 'Resumen', icon: BarChart3 },
          { to: '/usuarios', label: 'Usuarios', icon: UserRoundPlus },
        ]
      : []),
  ]

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-zinc-200/80 bg-white/80 backdrop-blur-md lg:flex">
        <div className="flex items-center gap-3 px-5 pb-4 pt-6">
          <span
            aria-hidden="true"
            className="grid size-11 shrink-0 place-items-center rounded-xl bg-linear-to-br from-cobalt to-cobalt-deep text-white shadow-sm"
          >
            <Scissors size={22} strokeWidth={2.25} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold tracking-tight text-ink">Turnos IA</p>
            <p className="truncate text-sm text-zinc-600">{username}</p>
          </div>
        </div>

        <nav aria-label="Secciones del panel" className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-2">
          {items.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="inline-flex min-h-12 items-center gap-3 rounded-xl px-4 text-base font-semibold text-cobalt-deep transition-colors hover:bg-blue-50"
            >
              <item.icon size={20} aria-hidden="true" />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="border-t border-zinc-200/80 p-3">
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-base font-semibold text-ink transition-colors hover:bg-zinc-100"
          >
            <LogOut size={20} aria-hidden="true" />
            Salir
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-zinc-200/80 bg-white/75 backdrop-blur-md lg:hidden">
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
            {items.map((item) => (
              <Link key={item.to} to={item.to} className={mobileLinkClass} aria-label={item.label}>
                <item.icon size={18} aria-hidden="true" />
              </Link>
            ))}
            <button
              type="button"
              onClick={() => void logout()}
              aria-label="Salir"
              className="inline-flex min-h-12 shrink-0 items-center rounded-xl border border-zinc-300 bg-white px-2 text-base font-semibold text-ink transition-colors hover:bg-zinc-100"
            >
              <LogOut size={18} aria-hidden="true" />
            </button>
          </nav>
        </div>
      </header>
    </>
  )
}
