import { useEffect, useState } from 'react'
import { Tag, Wallet } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import type { AppointmentResponse } from '../api/types'
import { formatAssigned, formatShortDate, formatTime, isoPlusDays } from '../lib/bogota'
import { formatPrice } from '../lib/services'
import { StatusPill } from '../components/StatusPill'

/**
 * Detalle de un servicio dentro del período del Resumen: clientas, fechas,
 * precios y estados. La suma se muestra como referencia (cada cita ya trae su
 * precio del backend).
 */
export function ResumenServicioPage() {
  const [params] = useSearchParams()
  const from = params.get('from') ?? ''
  const to = params.get('to') ?? ''
  const service = params.get('service') ?? ''

  const [appointments, setAppointments] = useState<AppointmentResponse[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!from || !to) return
    let active = true
    api
      .listAppointments({ from, to: isoPlusDays(to, 1) })
      .then((list) => {
        if (!active) return
        setAppointments(list.filter((appointment) => appointment.serviceName === service))
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [from, to, service])

  const total = appointments?.reduce((sum, appointment) => sum + appointment.priceCharged, 0) ?? 0

  return (
    <main className="aurora min-h-[calc(100vh-4.5rem)] px-5 py-8 sm:py-12">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <Link
          to="/resumen"
          className="inline-flex min-h-12 w-fit items-center gap-2 rounded-xl px-2 text-base font-semibold text-cobalt-deep transition-colors hover:bg-white/70"
        >
          <span aria-hidden="true">←</span>
          Volver a Resumen
        </Link>

        <div className="rounded-3xl border border-white/70 bg-white/90 p-6 shadow-xl shadow-blue-900/10 backdrop-blur-md sm:p-8">
          <h1 className="flex items-center gap-3 text-4xl font-semibold tracking-tight text-ink">
            <Tag size={32} className="text-cobalt" aria-hidden="true" />
            {service}
          </h1>
          <p className="mt-2 text-lg text-zinc-600">
            Citas de este servicio: {from} al {to}
          </p>

          {appointments !== null && appointments.length > 0 && (
            <p className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50/60 px-5 py-4 text-xl font-semibold tabular-nums text-cobalt-deep">
              <Wallet size={22} className="text-cobalt" aria-hidden="true" />
              Suma del período: {formatPrice(total)}
            </p>
          )}

          {failed && (
            <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-base font-medium text-red-900">
              No pudimos cargar las citas. Vuelve al Resumen e intenta de nuevo.
            </p>
          )}

          {!failed && appointments === null && from && to && (
            <p role="status" className="mt-6 text-lg font-medium text-ink">
              Cargando citas…
            </p>
          )}

          {!failed && appointments !== null && appointments.length === 0 && (
            <p className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white p-5 text-center text-lg font-medium text-ink">
              No hay citas de este servicio en este período.
            </p>
          )}

          {!failed && appointments !== null && appointments.length > 0 && (
            <ol className="mt-6 divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
              {appointments.map((appointment) => (
                <li key={appointment.id} className="flex flex-col gap-2 px-5 py-5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <time dateTime={appointment.start} className="text-lg font-semibold tabular-nums text-ink">
                      {formatShortDate(appointment.start)} · {formatTime(appointment.start)}
                    </time>
                    <StatusPill status={appointment.status} />
                  </div>
                  <p className="text-lg font-medium text-ink">
                    {appointment.clientFirstName} {appointment.clientLastName}
                  </p>
                  {appointment.clientPhone && (
                    <p className="text-base text-zinc-600">Teléfono: {appointment.clientPhone}</p>
                  )}
                  <p className="text-base font-semibold tabular-nums text-ink">
                    {formatPrice(appointment.priceCharged)}
                  </p>
                  <p className="text-base text-zinc-600">Asignada el {formatAssigned(appointment.createdAt)}</p>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </main>
  )
}
