import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import type { ServiceResponse } from '../api/types'
import { bogotaInstant, todayIso } from '../lib/bogota'
import { messageFor } from '../lib/messages'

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
  'min-h-12 border-2 border-ink bg-white px-4 text-lg text-ink focus:border-cobalt disabled:bg-neutral-100'
const labelClass = 'text-lg font-semibold text-ink'

function validate(values: FormValues): string[] {
  const problems: string[] = []
  if (!values.firstName.trim()) problems.push('Escribe el nombre de la clienta.')
  if (!values.lastName.trim()) problems.push('Escribe el apellido de la clienta.')
  if (!values.serviceTypeId) problems.push('Elige un servicio.')
  if (!values.date) problems.push('Elige la fecha.')
  if (!values.time) problems.push('Elige la hora de inicio.')
  const price = Number(values.price)
  if (values.price === '' || !Number.isInteger(price) || price < 0) {
    problems.push('Escribe el precio de la cita en pesos.')
  }
  return problems
}

export function NewAppointmentPage() {
  const navigate = useNavigate()
  const alertRef = useRef<HTMLDivElement>(null)
  const [services, setServices] = useState<ServiceResponse[] | null>(null)
  const [servicesFailed, setServicesFailed] = useState(false)
  const [values, setValues] = useState<FormValues>({
    firstName: '',
    lastName: '',
    phone: '',
    serviceTypeId: '',
    date: todayIso(),
    time: '',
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
        if (first) setValues((current) => ({ ...current, serviceTypeId: String(first.id), price: priceText(first) }))
      })
      .catch(() => {
        if (active) setServicesFailed(true)
      })
    return () => {
      active = false
    }
  }, [])

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  function chooseService(id: string) {
    const service = services?.find((item) => String(item.id) === id)
    setValues((current) => ({ ...current, serviceTypeId: id, price: service ? priceText(service) : current.price }))
  }

  function showProblems(messages: string[]) {
    setProblems(messages)
    requestAnimationFrame(() => alertRef.current?.focus())
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found = validate(values)
    if (found.length > 0) {
      showProblems(found)
      return
    }

    const name = `${values.firstName.trim()} ${values.lastName.trim()}`
    setSubmitting(true)
    setProblems([])
    try {
      await api.createAppointment({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        phone: values.phone.trim() || undefined,
        serviceTypeId: Number(values.serviceTypeId),
        start: bogotaInstant(values.date, values.time),
        price: Number(values.price),
      })
      navigate('/', { replace: true, state: { message: `Cita guardada para ${name} a las ${values.time}.` } })
    } catch (caught) {
      showProblems([messageFor(caught)])
    } finally {
      setSubmitting(false)
    }
  }

  const selected = services?.find((item) => String(item.id) === values.serviceTypeId)

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-5 pb-10 pt-6">
      <Link to="/" className="inline-flex min-h-12 items-center text-lg font-semibold text-cobalt-deep underline underline-offset-4">
        Volver a Hoy
      </Link>
      <h1 className="font-display text-4xl font-bold text-ink">Nueva cita</h1>

      {servicesFailed && (
        <p role="alert" className="border-l-4 border-red-800 bg-red-50 px-4 py-3 text-lg font-medium text-red-900">
          No pudimos cargar los servicios. Vuelve a Hoy e intenta de nuevo.
        </p>
      )}

      {services === null && !servicesFailed && (
        <p role="status" className="text-lg font-medium text-ink">
          Cargando servicios…
        </p>
      )}

      {services !== null && (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label htmlFor="firstName" className={labelClass}>
                Nombre
              </label>
              <input
                id="firstName"
                autoComplete="given-name"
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
                value={values.lastName}
                onChange={(event) => update('lastName', event.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="phone" className={labelClass}>
              Teléfono (opcional)
            </label>
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={values.phone}
              onChange={(event) => update('phone', event.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="serviceTypeId" className={labelClass}>
              Servicio
            </label>
            <select
              id="serviceTypeId"
              value={values.serviceTypeId}
              onChange={(event) => chooseService(event.target.value)}
              className={inputClass}
            >
              {services.length === 0 && <option value="">No hay servicios activos</option>}
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name} ({service.durationMin} min)
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label htmlFor="date" className={labelClass}>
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
              <label htmlFor="time" className={labelClass}>
                Hora de inicio
              </label>
              <input
                id="time"
                type="time"
                step={900}
                value={values.time}
                onChange={(event) => update('time', event.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="price" className={labelClass}>
              Precio (pesos)
            </label>
            <input
              id="price"
              type="number"
              inputMode="numeric"
              min={0}
              step={1000}
              value={values.price}
              onChange={(event) => update('price', event.target.value)}
              aria-describedby="price-hint"
              className={inputClass}
            />
            <p id="price-hint" className="text-base text-neutral-800">
              {selected && selected.price === null
                ? 'Este servicio no tiene precio fijo. Escribe cuánto cobras en esta cita.'
                : 'Viene del precio del servicio. Puedes cambiarlo para esta cita.'}
            </p>
          </div>

          {problems.length > 0 && (
            <div
              ref={alertRef}
              role="alert"
              tabIndex={-1}
              className="border-l-4 border-red-800 bg-red-50 px-4 py-3 text-lg font-medium text-red-900 focus:outline-none"
            >
              {problems.map((problem) => (
                <p key={problem}>{problem}</p>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="submit"
              disabled={submitting || services.length === 0}
              className="min-h-12 bg-cobalt px-6 text-lg font-semibold text-white hover:bg-cobalt-deep disabled:bg-neutral-400"
            >
              {submitting ? 'Guardando…' : 'Guardar cita'}
            </button>
            <Link
              to="/"
              className="inline-flex min-h-12 items-center justify-center border-2 border-ink px-6 text-lg font-semibold text-ink hover:bg-mist"
            >
              Cancelar
            </Link>
          </div>
        </form>
      )}
    </main>
  )
}

function priceText(service: ServiceResponse): string {
  return service.price === null ? '' : String(service.price)
}
