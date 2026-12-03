import { CalendarDays, Check, CircleAlert, Clock, Wallet } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import type { CreateAppointmentRequest, DayScheduleResponse, FreeSlotResponse, ServiceResponse } from '../api/types'
import { bogotaHm, bogotaInstant, todayIso } from '../lib/bogota'
import { messageFor } from '../lib/messages'
import { formatPrice, serviceVisual } from '../lib/services'

interface FormValues {
  firstName: string
  lastName: string
  phone: string
  serviceTypeId: string
  date: string
  time: string
  price: string
}

const inputClass =
  'min-h-12 w-full rounded-xl border border-zinc-300 bg-white px-4 text-lg text-ink outline-none transition-colors focus:border-cobalt focus:ring-4 focus:ring-blue-100 disabled:bg-zinc-100'
const labelClass = 'text-base font-semibold text-ink'

function hhmm(time: string | null): string {
  return time ? time.slice(0, 5) : ''
}

function validate(values: FormValues, day: DayScheduleResponse | null): string[] {
  const problems: string[] = []
  if (!values.firstName.trim()) problems.push('Escribe el nombre de la clienta.')
  if (!values.lastName.trim()) problems.push('Escribe el apellido de la clienta.')
  if (!values.serviceTypeId) problems.push('Elige un servicio.')
  if (!values.date) problems.push('Elige la fecha.')
  if (!values.time) problems.push('Elige la hora de inicio.')
  if (day && values.time) {
    if (!day.open) {
      problems.push('El salón no abre ese día. Elige otra fecha.')
    } else if (values.time < hhmm(day.openTime)) {
      problems.push(`Ese día abrimos a las ${hhmm(day.openTime)}. Elige una hora igual o posterior.`)
    } else if (values.time >= hhmm(day.closeTime)) {
      problems.push(`Ese día cerramos a las ${hhmm(day.closeTime)}. Elige una hora más temprana.`)
    }
  }
  const price = Number(values.price)
  if (values.price === '' || !Number.isInteger(price) || price < 0) {
    problems.push('Escribe el precio de la cita en pesos.')
  }
  return problems
}

function priceText(service: ServiceResponse): string {
  return service.price === null ? '' : String(service.price)
}

function scheduleText(day: DayScheduleResponse | null): string {
  if (!day) return ''
  if (!day.open) return 'Ese día el salón no abre. Elige otra fecha.'
  const lunch =
    day.lunchStart && day.lunchEnd ? ` Almuerzo de ${hhmm(day.lunchStart)} a ${hhmm(day.lunchEnd)}.` : ''
  return `Ese día abrimos de ${hhmm(day.openTime)} a ${hhmm(day.closeTime)}.${lunch}`
}

export function NewAppointmentPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const prefill = (location.state ?? null) as { date?: string; time?: string; serviceTypeId?: string } | null
  const alertRef = useRef<HTMLDivElement>(null)
  const [services, setServices] = useState<ServiceResponse[] | null>(null)
  const [servicesFailed, setServicesFailed] = useState(false)
  const [slots, setSlots] = useState<FreeSlotResponse[]>([])
  const [slotsLoaded, setSlotsLoaded] = useState(false)
  const [day, setDay] = useState<DayScheduleResponse | null>(null)
  const [values, setValues] = useState<FormValues>({
    firstName: '',
    lastName: '',
    phone: '',
    serviceTypeId: '',
    date: prefill?.date ?? todayIso(),
    time: prefill?.time ?? '',
    price: '',
  })
  const [problems, setProblems] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    api
      .listServices()
      .then((list) => {
        if (!active) return
        setServices(list)
        const first = list[0]
        const chosen = prefill?.serviceTypeId ?? (first ? String(first.id) : '')
        setValues((current) => ({
          ...current,
          serviceTypeId: chosen,
          price: priceText(list.find((item) => String(item.id) === chosen) ?? first),
        }))
      })
      .catch(() => {
        if (active) setServicesFailed(true)
      })
    return () => {
      active = false
    }
  }, [prefill])

  useEffect(() => {
    let active = true
    api
      .getDaySchedule(values.date)
      .then((schedule) => {
        if (active) setDay(schedule)
      })
      .catch(() => {
        if (active) setDay(null)
      })
    return () => {
      active = false
    }
  }, [values.date])

  useEffect(() => {
    if (!values.serviceTypeId || !values.date) return
    let active = true
    api
      .freeSlots(values.date, values.date, Number(values.serviceTypeId))
      .then((free) => {
        if (active) {
          setSlots(free)
          setSlotsLoaded(true)
        }
      })
      .catch(() => {
        if (active) setSlotsLoaded(true)
      })
    return () => {
      active = false
    }
  }, [values.date, values.serviceTypeId])

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }))
    if (key === 'date') {
      setSlots([])
      setSlotsLoaded(false)
    }
  }

  function chooseService(id: string) {
    const service = services?.find((item) => String(item.id) === id)
    setValues((current) => ({ ...current, serviceTypeId: id, price: service ? priceText(service) : current.price }))
    setSlots([])
    setSlotsLoaded(false)
  }

  function showProblems(messages: string[]) {
    setProblems(messages)
    requestAnimationFrame(() => alertRef.current?.focus())
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found = validate(values, day)
    if (found.length > 0) {
      showProblems(found)
      return
    }

    const name = `${values.firstName.trim()} ${values.lastName.trim()}`
    const body: CreateAppointmentRequest = {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      phone: values.phone.trim() || undefined,
      serviceTypeId: Number(values.serviceTypeId),
      start: bogotaInstant(values.date, values.time),
      price: Number(values.price),
    }
    setSubmitting(true)
    setProblems([])
    try {
      await api.createAppointment(body)
      navigate('/', { replace: true, state: { message: `Cita guardada para ${name} a las ${values.time}.` } })
    } catch (caught) {
      showProblems([messageFor(caught)])
    } finally {
      setSubmitting(false)
    }
  }

  const selected = services?.find((item) => String(item.id) === values.serviceTypeId)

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

        <div className="rounded-3xl border border-white/70 bg-white/90 p-6 shadow-xl shadow-blue-900/10 backdrop-blur-md sm:p-10">
          <h1 className="text-4xl font-semibold tracking-tight text-ink">Nueva cita</h1>
          <p className="mt-2 text-lg text-zinc-600">Elige el servicio, el día y la hora.</p>

          {servicesFailed && (
            <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-base font-medium text-red-900">
              No pudimos cargar los servicios. Vuelve a Hoy e intenta de nuevo.
            </p>
          )}

          {services === null && !servicesFailed && (
            <p role="status" className="mt-6 text-lg font-medium text-ink">
              Cargando servicios…
            </p>
          )}

          {services !== null && (
            <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-8">
              <fieldset className="flex flex-col gap-3">
                <legend className="mb-1 text-lg font-semibold text-ink">¿Qué servicio es?</legend>
                <div role="radiogroup" aria-label="Servicio" className="grid gap-3 sm:grid-cols-3">
                  {services.map((service) => {
                    const visual = serviceVisual(service.name)
                    const Icon = visual.icon
                    const checked = values.serviceTypeId === String(service.id)
                    return (
                      <label
                        key={service.id}
                        className={`group flex cursor-pointer flex-col overflow-hidden rounded-2xl border-2 bg-white text-left transition-all hover:-translate-y-0.5 hover:shadow-md has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-cobalt motion-reduce:transform-none ${
                          checked ? 'border-cobalt shadow-md shadow-blue-600/15' : 'border-zinc-200'
                        }`}
                      >
                        <input
                          type="radio"
                          name="serviceTypeId"
                          value={service.id}
                          checked={checked}
                          onChange={() => chooseService(String(service.id))}
                          className="sr-only"
                        />
                        {visual.image ? (
                          <img src={visual.image} alt="" className="aspect-[4/3] w-full bg-mist object-cover" />
                        ) : (
                          <span className="grid aspect-[4/3] w-full place-items-center bg-mist text-cobalt" aria-hidden="true">
                            <Icon size={40} />
                          </span>
                        )}
                        <span className="flex flex-1 flex-col gap-1 p-4">
                          <span className="flex items-center justify-between gap-2">
                            <span className="text-lg font-semibold text-ink">{service.name}</span>
                            <span
                              aria-hidden="true"
                              className={`grid size-6 place-items-center rounded-full border-2 ${
                                checked ? 'border-cobalt bg-cobalt text-white' : 'border-zinc-300 text-transparent'
                              }`}
                            >
                              <Check size={14} strokeWidth={3} />
                            </span>
                          </span>
                          <span className="flex items-center gap-1.5 text-base text-zinc-600">
                            <Clock size={16} aria-hidden="true" />
                            {service.durationMin} min
                          </span>
                          <span className="text-base font-medium text-ink">{formatPrice(service.price)}</span>
                        </span>
                      </label>
                    )
                  })}
                </div>
                {services.length === 0 && <p className="text-base text-zinc-600">No hay servicios activos.</p>}
              </fieldset>

              <fieldset className="grid gap-5 sm:grid-cols-2">
                <legend className="mb-1 text-lg font-semibold text-ink">¿Cuándo y para quién?</legend>
                <div className="flex flex-col gap-2">
                  <label htmlFor="firstName" className={labelClass}>
                    Nombre
                  </label>
                  <input
                    id="firstName"
                    autoComplete="given-name"
                    maxLength={120}
                    value={values.firstName}
                    onChange={(event) => update('firstName', event.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="lastName" className={labelClass}>
                    Apellido
                  </label>
                  <input
                    id="lastName"
                    autoComplete="family-name"
                    maxLength={120}
                    value={values.lastName}
                    onChange={(event) => update('lastName', event.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-col gap-2 sm:col-span-2">
                  <label htmlFor="phone" className={labelClass}>
                    Teléfono (opcional)
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    maxLength={20}
                    value={values.phone}
                    onChange={(event) => update('phone', event.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="date" className={`${labelClass} flex items-center gap-2`}>
                    <CalendarDays size={18} aria-hidden="true" />
                    Fecha
                  </label>
                  <input
                    id="date"
                    type="date"
                    min={todayIso()}
                    value={values.date}
                    onChange={(event) => update('date', event.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label htmlFor="time" className={`${labelClass} flex items-center gap-2`}>
                    <Clock size={18} aria-hidden="true" />
                    Hora de inicio
                  </label>
                  <input
                    id="time"
                    type="time"
                    step={900}
                    min={hhmm(day?.openTime ?? null) || undefined}
                    max={hhmm(day?.closeTime ?? null) || undefined}
                    value={values.time}
                    onChange={(event) => update('time', event.target.value)}
                    aria-describedby="schedule-hint"
                    className={inputClass}
                  />
                  <p id="schedule-hint" className="text-base text-zinc-600">
                    {scheduleText(day)}
                  </p>
                </div>
                <div className="flex flex-col gap-2 sm:col-span-2">
                  {slotsLoaded && slots.length === 0 && (
                    <p className="text-base font-medium text-amber-800">No hay huecos libres ese día con ese servicio.</p>
                  )}
                  {slotsLoaded && slots.length > 0 && (
                    <>
                      <p className="text-base font-semibold text-ink">Huecos disponibles:</p>
                      <div className="flex flex-wrap gap-2">
                        {slots.map((slot) => (
                          <button
                            key={slot.start}
                            type="button"
                            onClick={() => update('time', bogotaHm(slot.start))}
                            className={`min-h-11 rounded-xl border-2 px-3 text-base font-semibold transition-colors ${
                              values.time === bogotaHm(slot.start)
                                ? 'border-cobalt bg-cobalt text-white'
                                : 'border-zinc-300 bg-white text-ink hover:border-cobalt hover:text-cobalt'
                            }`}
                          >
                            {bogotaHm(slot.start)}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
                <div className="flex flex-col gap-2 sm:col-span-2">
                  <label htmlFor="price" className={`${labelClass} flex items-center gap-2`}>
                    <Wallet size={18} aria-hidden="true" />
                    Precio (pesos)
                  </label>
                  <input
                    id="price"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1000}
                    maxLength={13}
                    value={values.price}
                    onChange={(event) => update('price', event.target.value)}
                    aria-describedby="price-hint"
                    className={inputClass}
                  />
                  <p id="price-hint" className="text-base text-zinc-600">
                    {selected && selected.price === null
                      ? 'Este servicio no tiene precio fijo. Escribe cuánto cobras en esta cita.'
                      : 'Viene del precio del servicio. Puedes cambiarlo para esta cita.'}
                  </p>
                </div>
              </fieldset>

              {problems.length > 0 && (
                <div
                  ref={alertRef}
                  role="alert"
                  tabIndex={-1}
                  className="flex gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-base font-medium text-red-900 focus:outline-none"
                >
                  <CircleAlert size={22} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="flex flex-col gap-1">
                    {problems.map((problem) => (
                      <p key={problem}>{problem}</p>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-zinc-200 pt-6 sm:flex-row sm:justify-end">
                <Link
                  to="/"
                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-zinc-300 bg-white px-6 text-base font-semibold text-ink transition-colors hover:bg-zinc-100"
                >
                  Cancelar
                </Link>
                <button
                  type="submit"
                  disabled={submitting || services.length === 0}
                  className="min-h-12 rounded-xl bg-cobalt px-6 text-base font-semibold text-white shadow-md shadow-blue-600/25 transition-colors hover:bg-cobalt-deep disabled:bg-zinc-400 disabled:shadow-none"
                >
                  {submitting ? 'Guardando…' : 'Guardar cita'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </main>
  )
}
