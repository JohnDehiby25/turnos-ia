import { Wallet } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import type { AppointmentResponse, AppointmentStatus, StatsSummary } from '../api/types'
import { formatAssigned, formatShortDate, formatTime, isoPlusDays } from '../lib/bogota'
import { formatPrice } from '../lib/services'
import { StatusPill } from '../components/StatusPill'

type MoneyKey = 'earned' | 'projected' | 'notCollected'

const MONEY_BY_STATUS: Record<AppointmentStatus, MoneyKey> = {
  SCHEDULED: 'projected',
  ATTENDED: 'earned',
  CANCELLED: 'notCollected',
  NO_SHOW: 'notCollected',
}

const MONEY_LABEL: Record<MoneyKey, string> = {
  earned: 'ganado',
  projected: 'por cobrar',
  notCollected: 'no percibido',
}

const STATUS_LABEL: Record<AppointmentStatus, string> = {
  SCHEDULED: 'Por atender',
  ATTENDED: 'Atendidas',
  CANCELLED: 'Canceladas',
  NO_SHOW: 'No asistió',
}

export function ResumenDetallePage() {
  const [params] = useSearchParams()
  const status = (params.get('status') ?? 'ATTENDED') as AppointmentStatus
  const from = params.get('from') ?? ''
  const to = params.get('to') ?? ''
  const label = params.get('label') ?? STATUS_LABEL[status]

  const [appointments, setAppointments] = useState<AppointmentResponse[] | null>(null)
  const [money, setMoney] = useState<number | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!from || !to) return
    let active = true
    Promise.allSettled([
      api.listAppointments({ from, to: isoPlusDays(to, 1), status }),
      api.statsSummary({ from, to }),
    ]).then(([listResult, statsResult]) => {
      if (!active) return
      if (listResult.status === 'fulfilled') {
        setAppointments(listResult.value)
      } else {
        setFailed(true)
      }
      if (statsResult.status === 'fulfilled') {
        const summary = statsResult.value as StatsSummary
        setMoney(summary[MONEY_BY_STATUS[status]])
      }
    })
    return () => {
      active = false
    }
  }, [status, from, to])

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
          <h1 className="text-4xl font-semibold tracking-tight text-ink">{label}</h1>
          <p className="mt-2 text-lg text-zinc-600">
            {from} al {to}
          </p>

          {(!from || !to) && (
            <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-base font-medium text-red-900">
              Falta el período. Vuelve al Resumen e intenta de nuevo.
            </p>
          )}

          {money !== null && (
            <p className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50/60 px-5 py-4 text-xl font-semibold tabular-nums text-cobalt-deep">
              <Wallet size={22} className="text-cobalt" aria-hidden="true" />
              {MONEY_LABEL[MONEY_BY_STATUS[status]]}: {formatPrice(money)}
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
              No hay citas con este estado en este período.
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
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-base">
                    <span className="text-zinc-600">{appointment.serviceName}</span>
                    <span className="font-semibold tabular-nums text-ink">{formatPrice(appointment.priceCharged)}</span>
                  </div>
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
