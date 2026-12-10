import { CircleAlert, Tag } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { ServiceResponse } from '../api/types'
import { messageFor } from '../lib/messages'
import { formatPrice, serviceVisual } from '../lib/services'

const labelClass = 'text-base font-semibold text-ink'

function Row({
  service,
  onSaved,
}: {
  service: ServiceResponse
  onSaved: (message: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [price, setPrice] = useState(service.price === null ? '' : String(service.price))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const visual = serviceVisual(service.name)
  const Icon = visual.icon

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (price.trim() === '') {
      setError('Escribe un precio o déjalo como "por confirmar".')
      return
    }
    const value = Number(price)
    if (!Number.isInteger(value) || value < 0) {
      setError('El precio debe ser un número entero en pesos.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await api.updateServicePrice(service.id, { price: value })
      onSaved(`Precio de ${service.name} guardado.`)
      setEditing(false)
    } catch (caught) {
      setError(messageFor(caught))
    } finally {
      setBusy(false)
    }
  }

  async function clearPrice() {
    setBusy(true)
    setError(null)
    try {
      await api.updateServicePrice(service.id, { price: null })
      onSaved(`Precio de ${service.name} quedó como "por confirmar".`)
      setEditing(false)
    } catch (caught) {
      setError(messageFor(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="flex flex-col gap-3 border-b border-zinc-200 px-5 py-4 last:border-b-0 sm:px-6">
      <div className="flex items-center gap-4">
        {visual.image ? (
          <img src={visual.image} alt="" className="size-14 shrink-0 rounded-xl bg-mist object-cover ring-1 ring-zinc-200" />
        ) : (
          <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-xl bg-mist text-cobalt">
            <Icon size={24} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-lg font-semibold text-ink">{service.name}</p>
          <p className="text-base text-zinc-600">{service.durationMin} min</p>
        </div>
        {!editing && (
          <div className="flex flex-col items-end gap-2">
            <span
              className={`rounded-full px-3 py-1 text-base font-semibold ring-1 ring-inset ${
                service.price === null ? 'bg-amber-50 text-amber-800 ring-amber-200' : 'bg-blue-50 text-blue-800 ring-blue-200'
              }`}
            >
              {formatPrice(service.price)}
            </span>
            <button
              type="button"
              onClick={() => {
                setPrice(service.price === null ? '' : String(service.price))
                setEditing(true)
              }}
              className="min-h-12 rounded-xl border border-zinc-300 bg-white px-4 text-base font-semibold text-ink transition-colors hover:bg-zinc-100"
            >
              Cambiar precio
            </button>
          </div>
        )}
      </div>

      {editing && (
        <form onSubmit={save} noValidate className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50/60 p-4">
          <div className="flex flex-col gap-2">
            <label htmlFor={`precio-${service.id}`} className="text-base font-semibold text-ink">
              Precio en pesos
            </label>
            <input
              id={`precio-${service.id}`}
              type="number"
              inputMode="numeric"
              min={0}
              step={1000}
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              className="min-h-12 rounded-xl border border-zinc-300 bg-white px-4 text-lg text-ink outline-none focus:border-cobalt focus:ring-4 focus:ring-blue-100"
            />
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
              {busy ? 'Guardando…' : 'Guardar precio'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void clearPrice()}
              className="min-h-12 rounded-xl border border-zinc-300 bg-white px-5 text-base font-semibold text-ink transition-colors hover:bg-zinc-100 disabled:text-zinc-400"
            >
              Dejar "por confirmar"
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setEditing(false)}
              className="min-h-12 rounded-xl px-4 text-base font-semibold text-zinc-600 transition-colors hover:text-ink"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </li>
  )
}

export function PreciosPage() {
  const [services, setServices] = useState<ServiceResponse[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [reload, setReload] = useState(0)
  const [name, setName] = useState('')
  const [durationMin, setDurationMin] = useState('')
  const [price, setPrice] = useState('')
  const [problems, setProblems] = useState<string[]>([])
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    let active = true
    api
      .listServices()
      .then((list) => {
        if (active) {
          setServices(list)
          setFailed(false)
        }
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [reload])

  function onSaved(message: string) {
    setNotice(message)
    setReload((n) => n + 1)
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found: string[] = []
    const minutes = Number(durationMin)
    if (!name.trim()) found.push('Escribe el nombre del servicio.')
    if (!durationMin.trim() || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
      found.push('La duración debe ser un número de minutos entre 1 y 1440.')
    }
    const parsedPrice = price.trim() === '' ? null : Number(price)
    if (parsedPrice !== null && (!Number.isInteger(parsedPrice) || parsedPrice < 0)) {
      found.push('El precio debe ser un número entero en pesos (o déjalo vacío para "por confirmar").')
    }
    if (found.length > 0) {
      setProblems(found)
      return
    }
    setCreating(true)
    setProblems([])
    setNotice(null)
    try {
      await api.createService({ name: name.trim(), durationMin: minutes, price: parsedPrice })
      setNotice(`Servicio "${name.trim()}" creado. Ya aparece en Nueva cita.`)
      setName('')
      setDurationMin('')
      setPrice('')
      setReload((n) => n + 1)
    } catch (caught) {
      setProblems([messageFor(caught)])
    } finally {
      setCreating(false)
    }
  }

  return (
    <main className="aurora min-h-[calc(100vh-4.5rem)] px-5 py-8 sm:py-12">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <Link
          to="/"
          className="inline-flex min-h-12 w-fit items-center gap-2 rounded-xl px-2 text-base font-semibold text-cobalt-deep transition-colors hover:bg-white/70"
        >
          <span aria-hidden="true">←</span>
          Volver a Hoy
        </Link>

        <div className="rounded-3xl border border-white/70 bg-white/90 p-6 shadow-xl shadow-blue-900/10 backdrop-blur-md sm:p-8">
          <h1 className="flex items-center gap-3 text-4xl font-semibold tracking-tight text-ink">
            <Tag size={32} className="text-cobalt" aria-hidden="true" />
            Precios
          </h1>
          <p className="mt-2 text-lg text-zinc-600">
            El precio de cada servicio es la referencia para nuevas citas. Cambiarlo no toca las citas ya guardadas.
          </p>

          {notice && (
            <p role="status" className="mt-4 rounded-xl border border-blue-200 bg-white px-4 py-3 text-base font-medium text-cobalt-deep shadow-sm">
              {notice}
            </p>
          )}

          <form
            onSubmit={handleCreate}
            noValidate
            className="mt-6 flex flex-col gap-4 rounded-2xl border border-blue-200 bg-blue-50/60 p-5"
          >
            <h2 className="text-xl font-semibold text-ink">Nuevo servicio</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-2">
                <label htmlFor="service-name" className={labelClass}>
                  Nombre
                </label>
                <input
                  id="service-name"
                  maxLength={120}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="min-h-12 w-full rounded-xl border border-zinc-300 bg-white px-4 text-lg text-ink outline-none transition-colors focus:border-cobalt focus:ring-4 focus:ring-blue-100"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="service-duration" className={labelClass}>
                  Duración (min)
                </label>
                <input
                  id="service-duration"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={1440}
                  step={5}
                  value={durationMin}
                  onChange={(event) => setDurationMin(event.target.value)}
                  className="min-h-12 w-full rounded-xl border border-zinc-300 bg-white px-4 text-lg text-ink outline-none transition-colors focus:border-cobalt focus:ring-4 focus:ring-blue-100"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="service-price" className={labelClass}>
                  Precio (opcional)
                </label>
                <input
                  id="service-price"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1000}
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  aria-describedby="service-price-hint"
                  className="min-h-12 w-full rounded-xl border border-zinc-300 bg-white px-4 text-lg text-ink outline-none transition-colors focus:border-cobalt focus:ring-4 focus:ring-blue-100"
                />
                <p id="service-price-hint" className="text-base text-zinc-600">
                  Vacío = precio "por confirmar".
                </p>
              </div>
            </div>

            {problems.length > 0 && (
              <div role="alert" className="flex gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-base font-medium text-red-900">
                <CircleAlert size={22} className="mt-0.5 shrink-0" aria-hidden="true" />
                <div className="flex flex-col gap-1">
                  {problems.map((problem) => (
                    <p key={problem}>{problem}</p>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={creating}
              className="btn-primary min-h-12 w-fit rounded-xl px-6 text-base font-semibold text-white"
            >
              {creating ? 'Creando…' : 'Crear servicio'}
            </button>
          </form>

          {failed && (
            <div className="mt-4 flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
              <p role="alert" className="flex items-start gap-2 text-base font-medium text-red-900">
                <CircleAlert size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
                No pudimos cargar los servicios. Intenta de nuevo.
              </p>
              <button
                type="button"
                onClick={() => setReload((n) => n + 1)}
                className="min-h-12 rounded-xl bg-cobalt px-4 text-base font-semibold text-white transition-colors hover:bg-cobalt-deep"
              >
                Intentar de nuevo
              </button>
            </div>
          )}

          {services === null && !failed && (
            <p role="status" className="mt-4 text-lg font-medium text-ink">
              Cargando servicios…
            </p>
          )}

          {services !== null && (
            <ol className="mt-6 divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
              {services.map((service) => (
                <Row key={service.id} service={service} onSaved={onSaved} />
              ))}
            </ol>
          )}
        </div>
      </div>
    </main>
  )
}
