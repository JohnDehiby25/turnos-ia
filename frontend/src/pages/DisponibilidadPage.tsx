import { CalendarClock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import type { FreeSlotResponse, ServiceResponse } from '../api/types'
import { bogotaHm, formatShortDate, isoInDays, isoOfInstant, todayIso } from '../lib/bogota'

const inputClass =
  'min-h-12 w-full rounded-xl border border-zinc-300 bg-white px-4 text-lg text-ink outline-none transition-colors focus:border-cobalt focus:ring-4 focus:ring-blue-100'

interface DaySlots {
  date: string
  slots: FreeSlotResponse[]
}

function groupByDay(slots: FreeSlotResponse[]): DaySlots[] {
  const map = new Map<string, FreeSlotResponse[]>()
  for (const slot of slots) {
    const date = isoOfInstant(slot.start)
    const list = map.get(date)
    if (list) list.push(slot)
    else map.set(date, [slot])
  }
  return [...map.entries()].map(([date, daySlots]) => ({ date, slots: daySlots }))
}

export function DisponibilidadPage() {
  const navigate = useNavigate()
  const [services, setServices] = useState<ServiceResponse[]>([])
  const [servicesFailed, setServicesFailed] = useState(false)
  const [serviceId, setServiceId] = useState('')
  const [from, setFrom] = useState(() => todayIso())
  const [to, setTo] = useState(() => isoInDays(6))
  const [days, setDays] = useState<DaySlots[]>([])
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    api
      .listServices()
      .then((list) => {
        if (!active) return
        setServices(list)
        if (list[0]) setServiceId((current) => (current === '' ? String(list[0].id) : current))
      })
      .catch(() => {
        if (active) setServicesFailed(true)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!serviceId || !from || !to) return
    let active = true
    api
      .freeSlots(from, to, Number(serviceId))
      .then((slots) => {
        if (!active) return
        setDays(groupByDay(slots))
        setFailed(false)
        setLoaded(true)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [serviceId, from, to])

  function chooseService(id: string) {
    setLoading(true)
    setServiceId(id)
  }

  function changeFrom(value: string) {
    setLoading(true)
    setFrom(value)
  }

  function changeTo(value: string) {
    setLoading(true)
    setTo(value)
  }

  function chooseSlot(slot: FreeSlotResponse) {
    navigate('/citas/nueva', {
      state: { date: isoOfInstant(slot.start), time: bogotaHm(slot.start), serviceTypeId: serviceId },
    })
  }

  return (
    <main className="aurora min-h-[calc(100vh-4.25rem)] px-5 py-8 sm:py-12">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <Link
          to="/"
          className="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl px-2 text-base font-semibold text-cobalt-deep transition-colors hover:bg-white/70"
        >
          <span aria-hidden="true">←</span>
          Volver a Hoy
        </Link>

        <div className="rounded-3xl border border-white/70 bg-white/90 p-6 shadow-xl shadow-blue-900/10 backdrop-blur-md sm:p-8">
          <h1 className="flex items-center gap-3 text-4xl font-semibold tracking-tight text-ink">
            <CalendarClock size={32} className="text-cobalt" aria-hidden="true" />
            Disponibilidad
          </h1>
          <p className="mt-2 text-lg text-zinc-600">
            Mira los huecos libres para un servicio en un rango de fechas. Al tocar un hueco, puedes crear la cita con esa hora.
          </p>

          {servicesFailed && (
            <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-base font-medium text-red-900">
              No pudimos cargar los servicios. Vuelve a Hoy e intenta de nuevo.
            </p>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <label className="flex flex-col gap-2 text-base font-semibold text-ink">
              Servicio
              <select
                value={serviceId}
                onChange={(event) => chooseService(event.target.value)}
                className={inputClass}
              >
                {services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name} ({service.durationMin} min)
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-2 text-base font-semibold text-ink">
              Desde
              <input type="date" min={todayIso()} value={from} onChange={(event) => changeFrom(event.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-2 text-base font-semibold text-ink">
              Hasta
              <input type="date" min={from} value={to} onChange={(event) => changeTo(event.target.value)} className={inputClass} />
            </label>
          </div>

          {loading && (
            <p role="status" className="mt-6 text-lg font-medium text-ink">
              Buscando huecos…
            </p>
          )}

          {failed && !loading && (
            <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-base font-medium text-red-900">
              No pudimos buscar huecos. Revisa la conexión y las fechas, e intenta de nuevo.
            </p>
          )}

          {loaded && !loading && !failed && days.length === 0 && (
            <p className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-center text-lg font-medium text-ink">
              No hay huecos libres en ese rango con ese servicio.
            </p>
          )}

          {loaded && !loading && !failed && days.length > 0 && (
            <ol className="mt-6 flex flex-col gap-4">
              {days.map((day) => (
                <li key={day.date} className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
                  <h2 className="text-lg font-semibold capitalize text-ink">
                    {formatShortDate(`${day.date}T12:00:00Z`)}
                  </h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {day.slots.map((slot) => (
                      <button
                        key={slot.start}
                        type="button"
                        onClick={() => chooseSlot(slot)}
                        className="min-h-11 rounded-xl border-2 border-zinc-300 bg-white px-3 text-base font-semibold text-ink transition-colors hover:border-cobalt hover:text-cobalt"
                      >
                        {bogotaHm(slot.start)}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </main>
  )
}
