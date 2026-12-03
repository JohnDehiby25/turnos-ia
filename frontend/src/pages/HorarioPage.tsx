import { CalendarCheck, Clock, Pencil, Trash2, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { DayScheduleResponse } from '../api/types'
import { messageFor } from '../lib/messages'

const DAYS_SHOWN = 14

const dayLabel = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Bogota' })

function isoDate(offset: number): string {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'America/Bogota' }).format(date)
}

function hhmm(time: string | null | undefined): string {
  return time ? time.slice(0, 5) : ''
}

function time12(time: string): string {
  const [hourText, minute] = time.slice(0, 5).split(':')
  const hour = Number(hourText)
  const period = hour < 12 ? 'a. m.' : 'p. m.'
  const shown = hour % 12 === 0 ? 12 : hour % 12
  return `${shown}:${minute} ${period}`
}

function asIso(date: string, offset: number): string {
  const parsed = new Date(`${date}T12:00:00Z`)
  parsed.setUTCDate(parsed.getUTCDate() + offset)
  return parsed.toISOString().slice(0, 10)
}

function scheduleText(day: DayScheduleResponse): string {
  if (day.open) {
    const lunch = day.lunchStart && day.lunchEnd ? ` Almuerzo de ${time12(day.lunchStart)} a ${time12(day.lunchEnd)}.` : ''
    return `Abre a las ${time12(day.openTime ?? '')} y cierra a las ${time12(day.closeTime ?? '')}.${lunch}`
  }
  return day.decided ? 'Cerrado por decisión tuya.' : 'Sin definir todavía. Si trabajas este día, ábrelo con tus horas.'
}

interface DayEditorProps {
  date: string
  initial: DayScheduleResponse
  onSaved: () => void
  onClosed: () => void
}

function DayEditor({ date, initial, onSaved, onClosed }: DayEditorProps) {
  const [openTime, setOpenTime] = useState(hhmm(initial.openTime))
  const [closeTime, setCloseTime] = useState(hhmm(initial.closeTime))
  const [lunchStart, setLunchStart] = useState(hhmm(initial.lunchStart))
  const [lunchEnd, setLunchEnd] = useState(hhmm(initial.lunchEnd))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!openTime || !closeTime) {
      setError('Elige la hora de apertura y la de cierre.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await api.saveDaySchedule(date, { open: true, openTime, closeTime, lunchStart: lunchStart || undefined, lunchEnd: lunchEnd || undefined })
      onSaved()
    } catch (caught) {
      setError(messageFor(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="mt-4 flex flex-col gap-4 rounded-2xl border border-blue-200 bg-blue-50/60 p-4">
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-base font-semibold text-ink">
          Abre
          <input type="time" step={900} value={openTime} onChange={(e) => setOpenTime(e.target.value)} className="min-h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base" />
        </label>
        <label className="flex flex-col gap-1 text-base font-semibold text-ink">
          Cierra
          <input type="time" step={900} value={closeTime} onChange={(e) => setCloseTime(e.target.value)} className="min-h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base" />
        </label>
        <label className="flex flex-col gap-1 text-base font-semibold text-ink">
          Almuerzo desde (opcional)
          <input type="time" step={900} value={lunchStart} onChange={(e) => setLunchStart(e.target.value)} className="min-h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base" />
        </label>
        <label className="flex flex-col gap-1 text-base font-semibold text-ink">
          Almuerzo hasta (opcional)
          <input type="time" step={900} value={lunchEnd} onChange={(e) => setLunchEnd(e.target.value)} className="min-h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base" />
        </label>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-base font-medium text-red-900">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={busy}
          className="min-h-12 rounded-xl bg-cobalt px-5 text-base font-semibold text-white transition-colors hover:bg-cobalt-deep disabled:bg-zinc-400"
        >
          {busy ? 'Guardando…' : 'Guardar horario'}
        </button>
        <button
          type="button"
          onClick={onClosed}
          className="min-h-12 rounded-xl border border-zinc-300 bg-white px-5 text-base font-semibold text-ink transition-colors hover:bg-zinc-100"
        >
          Cerrar ese día
        </button>
      </div>
    </form>
  )
}

interface DayCardProps {
  date: string
  initial: DayScheduleResponse
  onChanged: () => void
}

function DayCard({ date, initial, onChanged }: DayCardProps) {
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isToday = date === isoDate(0)
  const label = dayLabel.format(new Date(`${date}T12:00:00Z`))

  async function closeDay() {
    setBusy(true)
    setError(null)
    try {
      await api.saveDaySchedule(date, { open: false })
      setEditing(false)
      onChanged()
    } catch (caught) {
      setError(messageFor(caught))
    } finally {
      setBusy(false)
    }
  }

  async function clearDecision() {
    setBusy(true)
    setError(null)
    try {
      await api.deleteDaySchedule(date)
      setEditing(false)
      onChanged()
    } catch (caught) {
      setError(messageFor(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold capitalize text-ink">
          {label}
          {isToday && <span className="ml-2 text-base font-medium text-cobalt">(hoy)</span>}
        </h2>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ring-1 ring-inset ${
            initial.open ? 'bg-green-50 text-green-800 ring-green-200' : initial.decided ? 'bg-red-50 text-red-800 ring-red-200' : 'bg-zinc-100 text-zinc-700 ring-zinc-300'
          }`}
        >
          {initial.open ? <CalendarCheck size={15} aria-hidden="true" /> : <X size={15} aria-hidden="true" />}
          {initial.open ? 'Abierto' : initial.decided ? 'Cerrado' : 'Sin definir'}
        </span>
      </div>

      <p className="mt-2 flex items-start gap-2 text-base text-zinc-600">
        <Clock size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
        {scheduleText(initial)}
      </p>

      {!editing && (
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 text-base font-semibold text-ink transition-colors hover:bg-zinc-100"
          >
            <Pencil size={16} aria-hidden="true" />
            {initial.open ? 'Cambiar horario' : 'Definir horario'}
          </button>
          {!initial.open && initial.decided && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void clearDecision()}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 text-base font-semibold text-zinc-600 transition-colors hover:bg-zinc-100 disabled:text-zinc-400"
            >
              <Trash2 size={16} aria-hidden="true" />
              Quitar decisión
            </button>
          )}
        </div>
      )}

      {editing && (
        <DayEditor
          date={date}
          initial={initial}
          onSaved={() => {
            setEditing(false)
            onChanged()
          }}
          onClosed={() => void closeDay()}
        />
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-base font-medium text-red-900">
          {error}
        </p>
      )}
    </li>
  )
}

export function HorarioPage() {
  const [offset, setOffset] = useState(0)
  const [days, setDays] = useState<DayScheduleResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [reload, setReload] = useState(0)

  const start = isoDate(offset)

  useEffect(() => {
    let active = true
    const dates = Array.from({ length: DAYS_SHOWN }, (_, i) => asIso(start, i))
    Promise.allSettled(dates.map((date) => api.getDaySchedule(date)))
      .then((results) => {
        if (!active) return
        setDays(
          results.flatMap((result, i) => (result.status === 'fulfilled' ? [result.value] : [defaultClosed(dates[i])])),
        )
        setFailed(results.some((result) => result.status === 'rejected'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [start, reload])

  function refresh() {
    setLoading(true)
    setReload((n) => n + 1)
  }

  return (
    <main className="aurora min-h-[calc(100vh-4.25rem)] px-5 py-8 sm:py-12">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <Link to="/" className="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl px-2 text-base font-semibold text-cobalt-deep transition-colors hover:bg-white/70">
          <span aria-hidden="true">←</span>
          Volver a Hoy
        </Link>

        <div className="rounded-3xl border border-white/70 bg-white/90 p-6 shadow-xl shadow-blue-900/10 backdrop-blur-md sm:p-8">
          <h1 className="text-4xl font-semibold tracking-tight text-ink">Horario</h1>
          <p className="mt-2 text-lg text-zinc-600">
            El horario no es fijo. Abre cada día con la hora de inicio, la de cierre y, si quieres, el almuerzo. Un día sin definir queda cerrado.
          </p>

          <div className="mt-6 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={offset === 0}
              onClick={() => {
                setLoading(true)
                setOffset((value) => value - DAYS_SHOWN)
              }}
              className="min-h-11 rounded-xl border border-zinc-300 bg-white px-4 text-base font-semibold text-ink transition-colors hover:bg-zinc-100 disabled:text-zinc-400"
            >
              ← Anteriores
            </button>
            <button
              type="button"
              onClick={() => {
                setLoading(true)
                setOffset((value) => value + DAYS_SHOWN)
              }}
              className="min-h-11 rounded-xl border border-zinc-300 bg-white px-4 text-base font-semibold text-ink transition-colors hover:bg-zinc-100"
            >
              Siguientes →
            </button>
          </div>

          {loading ? (
            <p role="status" className="mt-6 text-lg font-medium text-ink">
              Cargando días…
            </p>
          ) : (
            <ol className="mt-6 flex flex-col gap-3">
              {days.map((day) => (
                <DayCard key={day.date} date={day.date} initial={day} onChanged={refresh} />
              ))}
            </ol>
          )}

          {failed && (
            <p role="alert" className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-base font-medium text-amber-900">
              Algunos días no se pudieron cargar. Intenta de nuevo.
            </p>
          )}
        </div>
      </div>
    </main>
  )
}

function defaultClosed(date: string): DayScheduleResponse {
  return { date, open: false, openTime: null, closeTime: null, lunchStart: null, lunchEnd: null, decided: false }
}
