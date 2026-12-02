import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../api/client'
import type { AppointmentResponse, AppointmentStatus } from '../api/types'
import { formatAssigned, formatTime, todayIso, todayLabel } from '../lib/bogota'
import { messageFor } from '../lib/messages'

const STATUS: Record<AppointmentStatus, { label: string; icon: string; badge: string; edge: string }> = {
  SCHEDULED: { label: 'Por atender', icon: '●', badge: 'bg-cobalt text-white', edge: 'border-l-cobalt' },
  ATTENDED: { label: 'Atendida', icon: '✓', badge: 'bg-green-800 text-white', edge: 'border-l-green-800' },
  CANCELLED: { label: 'Cancelada', icon: '✕', badge: 'bg-red-800 text-white', edge: 'border-l-red-800' },
  NO_SHOW: { label: 'No asistió', icon: '!', badge: 'bg-neutral-600 text-white', edge: 'border-l-neutral-600' },
}

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; items: AppointmentResponse[]; loadedAt: number }

function StatusBadge({ status }: { status: AppointmentStatus }) {
  const config = STATUS[status]
  return (
    <span className={`inline-flex min-h-9 shrink-0 items-center gap-2 px-3 text-base font-semibold ${config.badge}`}>
      <span aria-hidden="true">{config.icon}</span>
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
    <li
      className={`border-b-2 border-b-ink/15 border-l-8 ${STATUS[appointment.status].edge} ${
        next ? 'bg-linear-to-r from-mist to-white' : ''
      }`}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          setOpen((value) => !value)
          setConfirming(false)
        }}
        className="flex min-h-12 w-full flex-col gap-2 px-4 py-4 text-left transition-colors hover:bg-mist/60"
      >
        <span className="flex flex-wrap items-center justify-between gap-3">
          <time dateTime={appointment.start} className="font-display text-2xl font-bold text-ink">
            {time}
          </time>
          <StatusBadge status={appointment.status} />
        </span>
        <span className="text-xl font-semibold text-ink">{name}</span>
        <span className="text-lg text-neutral-800">{appointment.serviceName}</span>
        {next && <span className="text-base font-semibold text-cobalt-deep">Siguiente cita</span>}
      </button>

      {open && (
        <div id={panelId} className="flex flex-col gap-4 border-t-2 border-ink/10 px-4 py-4">
          <p className="text-base text-neutral-800">Asignada el {formatAssigned(appointment.createdAt)}</p>

          {appointment.status !== 'SCHEDULED' && (
            <p className="text-lg text-ink">Esta cita ya no se puede cambiar.</p>
          )}

          {appointment.status === 'SCHEDULED' && !confirming && (
            <div role="group" aria-label={`Acciones de la cita de ${name}`} className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                disabled={busy}
                onClick={() => void changeStatus('ATTENDED', `${name} quedó como atendida.`)}
                className="min-h-12 bg-green-800 px-6 text-lg font-semibold text-white hover:bg-green-900 disabled:bg-neutral-400"
              >
                Marcar atendida
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirming(true)}
                className="min-h-12 border-2 border-red-800 px-6 text-lg font-semibold text-red-900 hover:bg-red-50 disabled:text-neutral-500"
              >
                Cancelar cita
              </button>
            </div>
          )}

          {confirming && (
            <div role="group" aria-label="Confirmar cancelación" className="flex flex-col gap-4 border-l-4 border-red-800 bg-red-50 px-4 py-4">
              <p className="text-lg font-medium text-red-900">
                ¿Cancelar la cita de {name} a las {time}?
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  autoFocus
                  disabled={busy}
                  onClick={() => setConfirming(false)}
                  className="min-h-12 border-2 border-ink bg-white px-6 text-lg font-semibold text-ink hover:bg-mist"
                >
                  No, volver
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void changeStatus('CANCELLED', `Cita de ${name} cancelada.`)}
                  className="min-h-12 bg-red-800 px-6 text-lg font-semibold text-white hover:bg-red-900 disabled:bg-neutral-400"
                >
                  Sí, cancelar cita
                </button>
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="border-l-4 border-red-800 bg-red-50 px-4 py-3 text-lg font-medium text-red-900">
              {error}
            </p>
          )}
        </div>
      )}
    </li>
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
    <>
      <section className="bg-linear-to-b from-mist to-white">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-5 pb-6 pt-8">
          <p className="text-lg capitalize text-neutral-800">{label}</p>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h1 className="font-display text-4xl font-bold text-ink">Hoy</h1>
            <Link
              to="/citas/nueva"
              className="inline-flex min-h-12 items-center bg-cobalt px-6 text-lg font-semibold text-white hover:bg-cobalt-deep"
            >
              Nueva cita
            </Link>
          </div>
        </div>
      </section>

      <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-5 pb-10">
        {notice && (
          <p role="status" className="border-l-4 border-cobalt bg-mist px-4 py-3 text-lg font-medium text-cobalt-deep">
            {notice}
          </p>
        )}

        {state.status === 'loading' && (
          <p role="status" className="text-lg font-medium text-ink">
            Cargando turnos…
          </p>
        )}

        {state.status === 'error' && (
          <div className="flex flex-col items-start gap-4 border-l-4 border-red-800 bg-red-50 px-4 py-4">
            <p role="alert" className="text-lg font-medium text-red-900">
              No pudimos cargar los turnos. Revisa la conexión e intenta de nuevo.
            </p>
            <button
              type="button"
              onClick={retry}
              className="min-h-12 bg-cobalt px-6 text-lg font-semibold text-white hover:bg-cobalt-deep"
            >
              Intentar de nuevo
            </button>
          </div>
        )}

        {state.status === 'ready' && state.items.length === 0 && (
          <p className="border-l-4 border-cobalt bg-mist px-4 py-4 text-lg text-ink">
            No hay turnos para hoy. Usa "Nueva cita" para agendar el primero.
          </p>
        )}

        {state.status === 'ready' && state.items.length > 0 && (
          <ol className="flex flex-col border-t-2 border-ink">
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
    </>
  )
}
