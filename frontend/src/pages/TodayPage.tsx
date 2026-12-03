import { CalendarDays, Check, ChevronDown, CircleAlert, Clock, Plus, UserRoundX, Wallet, X, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../api/client'
import type { AppointmentResponse, AppointmentStatus, StatsSummary } from '../api/types'
import { bogotaInstant, formatAssigned, formatShortDate, formatTime, isoInDays, isoOfInstant, todayIso, todayLabel } from '../lib/bogota'
import { messageFor } from '../lib/messages'
import { formatPrice, serviceVisual } from '../lib/services'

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

interface AppointmentItemProps {
  appointment: AppointmentResponse
  next: boolean
  showDate: boolean
  onChanged: (message: string) => void
}

function AppointmentItem({ appointment, next, showDate, onChanged }: AppointmentItemProps) {
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [rescheduling, setRescheduling] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [newDate, setNewDate] = useState(() => isoOfInstant(appointment.start))
  const [newTime, setNewTime] = useState('')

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

  async function submitReschedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!newTime) {
      setError('Elige la nueva hora.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await api.rescheduleAppointment(appointment.id, { start: bogotaInstant(newDate, newTime) })
      onChanged(`Cita de ${name} movida para el ${formatShortDate(new Date(`${newDate}T12:00:00Z`).toISOString())} a las ${newTime}.`)
      setRescheduling(false)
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
          setRescheduling(false)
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
          {showDate && (
            <span className="text-sm font-semibold capitalize text-cobalt-deep">{formatShortDate(appointment.start)}</span>
          )}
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

          {appointment.status === 'SCHEDULED' && !confirming && !rescheduling && (
            <div role="group" aria-label={`Acciones de la cita de ${name}`} className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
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
                onClick={() => void changeStatus('NO_SHOW', `${name} quedó como no asistió.`)}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-zinc-300 bg-white px-5 text-base font-semibold text-ink transition-colors hover:bg-zinc-100 disabled:text-zinc-400"
              >
                <UserRoundX size={18} aria-hidden="true" />
                No asistió
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setRescheduling(true)}
                className="min-h-12 rounded-xl border border-blue-300 bg-white px-5 text-base font-semibold text-cobalt-deep transition-colors hover:bg-blue-50 disabled:text-zinc-400"
              >
                Cambiar hora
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

          {rescheduling && (
            <form onSubmit={submitReschedule} noValidate className="flex flex-col gap-4 rounded-xl border border-blue-200 bg-blue-50/70 p-4">
              <p className="text-lg font-semibold text-ink">Cambiar la hora de {name}</p>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-base font-semibold text-ink">
                  Nueva fecha
                  <input
                    type="date"
                    min={todayIso()}
                    value={newDate}
                    onChange={(event) => setNewDate(event.target.value)}
                    className="min-h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base"
                  />
                </label>
                <label className="flex flex-col gap-1 text-base font-semibold text-ink">
                  Nueva hora
                  <input
                    type="time"
                    step={900}
                    value={newTime}
                    onChange={(event) => setNewTime(event.target.value)}
                    className="min-h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-12 rounded-xl bg-cobalt px-5 text-base font-semibold text-white transition-colors hover:bg-cobalt-deep disabled:bg-zinc-400"
                >
                  {busy ? 'Guardando…' : 'Guardar hora'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setRescheduling(false)}
                  className="min-h-12 rounded-xl border border-zinc-300 bg-white px-5 text-base font-semibold text-ink transition-colors hover:bg-zinc-100"
                >
                  Volver
                </button>
              </div>
            </form>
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

function Stat({ value, label, icon: Icon }: { value: string; label: string; icon: LucideIcon }) {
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

function SectionHeading({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="border-b-2 border-ink/10 pb-2 text-2xl font-semibold tracking-tight text-ink">
      {children}
    </h2>
  )
}

function EmptyCard({ children }: { children: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-center shadow-sm">
      <p className="text-lg font-medium text-ink">{children}</p>
    </div>
  )
}

function ErrorCard({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-2xl border border-red-200 bg-white p-5 shadow-sm">
      <p role="alert" className="text-lg font-medium text-red-900">
        No pudimos cargar esta sección. Revisa la conexión e intenta de nuevo.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-12 rounded-xl bg-cobalt px-5 text-base font-semibold text-white transition-colors hover:bg-cobalt-deep"
      >
        Intentar de nuevo
      </button>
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
  const [today, setToday] = useState<LoadState>({ status: 'loading' })
  const [upcoming, setUpcoming] = useState<LoadState>({ status: 'loading' })
  const [summary, setSummary] = useState<StatsSummary | null>(null)

  useEffect(() => {
    let active = true
    Promise.allSettled([
      api.listAppointments({ date }),
      api.listAppointments({ from: isoInDays(1), to: isoInDays(14), status: 'SCHEDULED' }),
      api.statsSummary({ period: 'DAY', date }),
    ]).then(([todayResult, upcomingResult, statsResult]) => {
      if (!active) return
      setToday(
        todayResult.status === 'fulfilled'
          ? { status: 'ready', items: todayResult.value, loadedAt: Date.now() }
          : { status: 'error' },
      )
      setUpcoming(
        upcomingResult.status === 'fulfilled'
          ? { status: 'ready', items: upcomingResult.value, loadedAt: Date.now() }
          : { status: 'error' },
      )
      if (statsResult.status === 'fulfilled') setSummary(statsResult.value)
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
    setToday({ status: 'loading' })
    setUpcoming({ status: 'loading' })
    setAttempt((n) => n + 1)
  }

  const nextId =
    today.status === 'ready'
      ? today.items.find((item) => item.status === 'SCHEDULED' && Date.parse(item.start) >= today.loadedAt)?.id
      : undefined

  return (
    <div className="flex min-h-[calc(100vh-4.25rem)] flex-col">
      <section className="aurora">
        <div className="mx-auto w-full max-w-3xl px-5 pb-16 pt-10 sm:pt-14">
          <p className="text-base font-medium capitalize text-zinc-600">{label}</p>
          <h1 className="mt-1 text-5xl font-semibold tracking-tight text-ink sm:text-6xl">Hoy</h1>
          <div className="mt-6 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat
              value={summary ? String(summary.countByStatus.SCHEDULED ?? 0) : '—'}
              label="por atender"
              icon={Clock}
            />
            <Stat
              value={summary ? String(summary.countByStatus.ATTENDED ?? 0) : '—'}
              label="atendidas"
              icon={Check}
            />
            <Stat
              value={summary ? formatPrice(summary.earned) : '—'}
              label="ganado hoy"
              icon={Wallet}
            />
            <Stat
              value={summary ? formatPrice(summary.projected) : '—'}
              label="por cobrar"
              icon={CalendarDays}
            />
          </div>
        </div>
      </section>

      <main className="mx-auto -mt-10 flex w-full max-w-3xl flex-1 flex-col gap-8 px-5 pb-32">
        {notice && (
          <p role="status" className="rounded-xl border border-blue-200 bg-white px-4 py-3 text-base font-medium text-cobalt-deep shadow-sm">
            {notice}
          </p>
        )}

        <section aria-labelledby="hoy-seccion" className="flex flex-col gap-3">
          <SectionHeading id="hoy-seccion">Citas de hoy</SectionHeading>

          {today.status === 'loading' && (
            <p role="status" className="rounded-2xl border border-zinc-200 bg-white p-5 text-lg font-medium text-ink shadow-sm">
              Cargando turnos…
            </p>
          )}

          {today.status === 'error' && <ErrorCard onRetry={retry} />}

          {today.status === 'ready' && today.items.length === 0 && (
            <EmptyCard>No hay citas para hoy. Crea la primera con el botón de abajo.</EmptyCard>
          )}

          {today.status === 'ready' && today.items.length > 0 && (
            <ol className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
              {today.items.map((appointment) => (
                <AppointmentItem
                  key={appointment.id}
                  appointment={appointment}
                  next={appointment.id === nextId}
                  showDate={false}
                  onChanged={refresh}
                />
              ))}
            </ol>
          )}
        </section>

        <section aria-labelledby="proximos-seccion" className="flex flex-col gap-3">
          <SectionHeading id="proximos-seccion">Próximos días</SectionHeading>

          {upcoming.status === 'loading' && (
            <p role="status" className="text-lg font-medium text-ink">
              Cargando próximas citas…
            </p>
          )}

          {upcoming.status === 'error' && <ErrorCard onRetry={retry} />}

          {upcoming.status === 'ready' && upcoming.items.length === 0 && (
            <EmptyCard>No tienes citas pendientes en los próximos 14 días.</EmptyCard>
          )}

          {upcoming.status === 'ready' && upcoming.items.length > 0 && (
            <ol className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
              {upcoming.items.map((appointment) => (
                <AppointmentItem
                  key={appointment.id}
                  appointment={appointment}
                  next={false}
                  showDate
                  onChanged={refresh}
                />
              ))}
            </ol>
          )}
        </section>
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
