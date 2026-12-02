import { LogOut, Scissors } from 'lucide-react'
import { useSession } from '../auth/session'

export function SessionHeader({ username }: { username: string }) {
  const { logout } = useSession()

  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200/80 bg-white/75 backdrop-blur-md">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-xl bg-linear-to-br from-cobalt to-cobalt-deep text-white shadow-sm"
          >
            <Scissors size={20} strokeWidth={2.25} />
          </span>
          <div className="min-w-0">
            <p className="text-lg font-semibold tracking-tight text-ink">Turnos IA</p>
            <p className="truncate text-base text-zinc-600">{username}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 text-base font-semibold text-ink transition-colors hover:bg-zinc-100"
        >
          <LogOut size={18} aria-hidden="true" />
          Salir
        </button>
      </div>
    </header>
  )
}
