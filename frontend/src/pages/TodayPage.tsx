import { CalendarDays, Check, ChevronDown, CircleAlert, Clock, Plus, X, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../api/client'
import type { AppointmentResponse, AppointmentStatus } from '../api/types'
import { formatAssigned, formatTime, todayIso, todayLabel } from '../lib/bogota'
import { messageFor } from '../lib/messages'
import { serviceVisual } from '../lib/services'

const STATUS: Record<AppointmentStatus, { label: string; icon: LucideIcon; className: string }> = {
  SCHEDULED: { label: 'Por atender', icon: Clock, className: 'bg-blue-50 text-blue-800 ring-blue-200' },
  ATTENDED: { label: 'Atendida', icon: Check, className: 'bg-green-50 text-green-800 ring-green-200' },
  CANCELLED: { label: 'Cancelada', icon: X, className: 'bg-red-50 text-red-800 ring-red-200' },
  NO_SHOW: { label: 'No asistió', icon: CircleAlert, className: 'bg-zinc-100 text-zinc-700 ring-zinc-300' },
}

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; items: AppointmentResponse[]; loadedAt: number }

function StatusPill({ status }: { status: AppointmentStatus }) {
  const config = STATUS[status]
  const Icon = config.icon
  return (
    <span
      className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ring-1 ring-inset ${config.className}`}
    >
      <Icon size={16} strokeWidth={2.5} aria-hidden="true" />
      {config.label}
    </span>
  )
}

interface AppointmentItemProps {
  appointment: AppointmentResponse
  next: boolean
  onChanged: (message: string) => void
}

function AppointmentItem({ appointment, next, onChanged }: AppointmentItemProps) {
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const name = `${appointment.clientFirstName} ${appointment.clientLastName}`
  const time = formatTime(appointment.start)
  const panelId = `cita-${appointment.id}`

  async function changeStatus(status: AppointmentStatus, message: string) {
    setBusy(true)
    setError(null)
    try {
      await api.changeAppointmentStatus(appointment.id, { status })
      onChanged(message)
    } catch (caught) {
      setError(messageFor(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className={next ? 'bg-blue-50/60' : undefined}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          setOpen((value) => !value)
          setConfirming(false)
        }}
        className="group flex min-h-20 w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-zinc-50 active:bg-zinc-100 sm:px-6"
      >
        <time
          dateTime={appointment.start}
          className="w-24 shrink-0 text-lg font-semibold tabular-nums text-ink sm:w-28 sm:text-xl"
        >
          {time}
        </time>

        <ServiceThumb name={appointment.serviceName} />

        <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
          <span className="flex max-w-full flex-wrap items-center gap-2">
            <span className="truncate text-lg font-semibold text-ink transition-colors group-hover:text-cobalt">
              {name}
            </span>
            {next && (
              <span className="rounded-full bg-cobalt px-2.5 py-0.5 text-sm font-semibold text-white">Siguiente</span>
            )}
          </span>
          <span className="text-base text-zinc-600">{appointment.serviceName}</span>
          <StatusPill status={appointment.status} />
        </span>

        <ChevronDown
          size={22}
          aria-hidden="true"
          className={`shrink-0 text-zinc-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div id={panelId} className="flex flex-col gap-4 border-t border-zinc-200 bg-zinc-50/70 px-5 py-5 sm:px-6">
          <p className="text-base text-zinc-600">Asignada el {formatAssigned(appointment.createdAt)}</p>

          {appointment.status !== 'SCHEDULED' && (
            <p className="text-lg text-ink">Esta cita ya no se puede cambiar.</p>
          )}

          {appointment.status === 'SCHEDULED' && !confirming && (
            <div role="group" aria-label={`Acciones de la cita de ${name}`} className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                disabled={busy}
                onClick={() => void changeStatus('ATTENDED', `${name} quedó como atendida.`)}
                className="min-h-12 rounded-xl bg-green-700 px-5 text-base font-semibold text-white transition-colors hover:bg-green-800 disabled:bg-zinc-400"
              >
                Marcar atendida
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirming(true)}
                className="min-h-12 rounded-xl border border-red-300 bg-white px-5 text-base font-semibold text-red-800 transition-colors hover:bg-red-50 disabled:text-zinc-400"
              >
                Cancelar cita
              </button>
            </div>
          )}

          {confirming && (
            <div role="group" aria-label="Confirmar cancelación" className="flex flex-col gap-4 rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-lg font-medium text-red-900">¿Cancelar la cita de {name} a las {time}?</p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  autoFocus
                  disabled={busy}
                  onClick={() => setConfirming(false)}
                  className="min-h-12 rounded-xl border border-zinc-300 bg-white px-5 text-base font-semibold text-ink transition-colors hover:bg-zinc-100"
                >
                  No, volver
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void changeStatus('CANCELLED', `Cita de ${name} cancelada.`)}
                  className="min-h-12 rounded-xl bg-red-700 px-5 text-base font-semibold text-white transition-colors hover:bg-red-800 disabled:bg-zinc-400"
                >
                  Sí, cancelar cita
                </button>
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-base font-medium text-red-900">
              {error}
            </p>
          )}
        </div>
      )}
    </li>
  )
}

function ServiceThumb({ name }: { name: string }) {
  const visual = serviceVisual(name)
  const Icon = visual.icon
  return visual.image ? (
    <img
      src={visual.image}
      alt=""
      className="hidden size-14 shrink-0 rounded-xl bg-mist object-cover ring-1 ring-zinc-200 sm:block"
    />
  ) : (
    <span aria-hidden="true" className="hidden size-14 shrink-0 place-items-center rounded-xl bg-mist text-cobalt sm:grid">
      <Icon size={24} />
    </span>
  )
}

function Stat({ value, label, icon: Icon }: { value: number; label: string; icon: LucideIcon }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white/80 px-5 py-4 shadow-sm backdrop-blur">
      <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-cobalt">
        <Icon size={22} />
      </span>
      <div>
        <p className="text-3xl font-semibold tabular-nums text-ink">{value}</p>
        <p className="text-base text-zinc-600">{label}</p>
      </div>
    </div>
  )
}

export function TodayPage() {
  const location = useLocation()
  const [date] = useState(() => todayIso())
  const [label] = useState(() => todayLabel())
  const [attempt, setAttempt] = useState(0)
  const [notice, setNotice] = useState<string | null>(
    () => (location.state as { message?: string } | null)?.message ?? null,
  )
  const [state, setState] = useState<LoadState>({ status: 'loading' })

  useEffect(() => {
    let active = true
    api
      .listAppointments({ date })
      .then((items) => {
        if (active) setState({ status: 'ready', items, loadedAt: Date.now() })
      })
      .catch(() => {
        if (active) setState((previous) => (previous.status === 'ready' ? previous : { status: 'error' }))
      })
    return () => {
      active = false
    }
  }, [date, attempt])

  function refresh(message: string) {
    setNotice(message)
    setAttempt((n) => n + 1)
  }

  function retry() {
    setState({ status: 'loading' })
    setAttempt((n) => n + 1)
  }

  const nextId =
    state.status === 'ready'
      ? state.items.find((item) => item.status === 'SCHEDULED' && Date.parse(item.start) >= state.loadedAt)?.id
      : undefined

  return (
    <div className="flex min-h-[calc(100vh-4.25rem)] flex-col">
      <section className="aurora">
        <div className="mx-auto w-full max-w-3xl px-5 pb-16 pt-10 sm:pt-14">
          <p className="text-base font-medium capitalize text-zinc-600">{label}</p>
          <h1 className="mt-1 text-5xl font-semibold tracking-tight text-ink sm:text-6xl">Hoy</h1>
          {state.status === 'ready' && (
            <div className="mt-6 grid max-w-md grid-cols-2 gap-3">
              <Stat value={state.items.length} label={state.items.length === 1 ? 'cita' : 'citas'} icon={CalendarDays} />
              <Stat
                value={state.items.filter((item) => item.status === 'SCHEDULED').length}
                label="por atender"
                icon={Clock}
              />
            </div>
          )}
        </div>
      </section>

      <main className="mx-auto -mt-10 flex w-full max-w-3xl flex-1 flex-col gap-4 px-5 pb-32">
        {notice && (
          <p role="status" className="rounded-xl border border-blue-200 bg-white px-4 py-3 text-base font-medium text-cobalt-deep shadow-sm">
            {notice}
          </p>
        )}

        {state.status === 'loading' && (
          <p role="status" className="rounded-2xl border border-zinc-200 bg-white p-5 text-lg font-medium text-ink shadow-sm">
            Cargando turnos…
          </p>
        )}

        {state.status === 'error' && (
          <div className="flex flex-col items-start gap-4 rounded-2xl border border-red-200 bg-white p-5 shadow-sm">
            <p role="alert" className="text-lg font-medium text-red-900">
              No pudimos cargar los turnos. Revisa la conexión e intenta de nuevo.
            </p>
            <button
              type="button"
              onClick={retry}
              className="min-h-12 rounded-xl bg-cobalt px-5 text-base font-semibold text-white transition-colors hover:bg-cobalt-deep"
            >
              Intentar de nuevo
            </button>
          </div>
        )}

        {state.status === 'ready' && state.items.length === 0 && (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-center shadow-sm">
            <p className="text-lg font-medium text-ink">No hay turnos para hoy.</p>
            <p className="mt-1 text-base text-zinc-600">Crea la primera cita con el botón de abajo.</p>
          </div>
        )}

        {state.status === 'ready' && state.items.length > 0 && (
          <ol className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
            {state.items.map((appointment) => (
              <AppointmentItem
                key={appointment.id}
                appointment={appointment}
                next={appointment.id === nextId}
                onChanged={refresh}
              />
            ))}
          </ol>
        )}
      </main>

      <div className="sticky bottom-0 z-10 border-t border-zinc-200/80 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-3xl px-5 py-3">
          <Link
            to="/citas/nueva"
            className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-cobalt text-lg font-semibold text-white shadow-lg shadow-blue-600/25 transition-colors hover:bg-cobalt-deep"
          >
            <Plus size={22} strokeWidth={2.5} aria-hidden="true" />
            Nueva cita
          </Link>
        </div>
      </div>
    </div>
  )
}
