import { BarChart3, Check, ChevronRight, CircleAlert, Clock, UserRoundX, Wallet, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { api } from '../api/client'
import type { AppointmentStatus, StatsSummary } from '../api/types'
import { todayIso } from '../lib/bogota'
import { messageFor } from '../lib/messages'
import { formatPrice } from '../lib/services'

type Period = 'DAY' | 'WEEK' | 'MONTH'

const PERIOD_LABEL: Record<Period, string> = {
  DAY: 'Día',
  WEEK: 'Semana',
  MONTH: 'Mes',
}

function detalleUrl(from: string, to: string, status: AppointmentStatus, label: string): string {
  const params = new URLSearchParams({ from, to, status, label })
  return `/resumen/detalle?${params.toString()}`
}

function Card({
  icon,
  label,
  value,
  to,
}: {
  icon: ReactNode
  label: string
  value: string
  to?: string
}) {
  const content = (
    <>
      <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-cobalt">
        {icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-xl font-semibold leading-tight tabular-nums text-ink">{value}</span>
        <span className="text-base text-zinc-600">{label}</span>
      </span>
      {to && <ChevronRight size={20} className="shrink-0 text-zinc-400" aria-hidden="true" />}
    </>
  )
  if (to) {
    return (
      <Link
        to={to}
        className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white px-5 py-4 shadow-sm transition-colors hover:border-cobalt"
      >
        {content}
      </Link>
    )
  }
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white px-5 py-4 shadow-sm">
      {content}
    </div>
  )
}

function MoneyCard({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white px-5 py-4 shadow-sm">
      <p className="flex items-center gap-2 text-base text-zinc-600">
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-cobalt">
          {icon}
        </span>
        {label}
      </p>
      <p className="mt-2 break-words text-2xl font-semibold leading-tight tabular-nums text-ink">{value}</p>
    </div>
  )
}

export function ResumenPage() {
  // El período por defecto es "Mes": así el dinero de todas las citas recientes
  // aparece de una, sin confundirse por la fecha de referencia.
  const [period, setPeriod] = useState<Period>('MONTH')
  const [date, setDate] = useState(() => todayIso())
  const [summary, setSummary] = useState<StatsSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    api
      .statsSummary({ period, date })
      .then((result) => {
        if (!active) return
        setSummary(result)
        setFailed(false)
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
  }, [period, date])

  function changePeriod(value: Period) {
    setLoading(true)
    setPeriod(value)
  }

  function changeDate(value: string) {
    setLoading(true)
    setDate(value)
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
            <BarChart3 size={32} className="text-cobalt" aria-hidden="true" />
            Resumen
          </h1>
          <p className="mt-2 text-lg text-zinc-600">Cuántas citas hubo y cuánto dinero dejaron en el período elegido.</p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-2 text-base font-semibold text-ink">
              Período
              <select
                value={period}
                onChange={(event) => changePeriod(event.target.value as Period)}
                className="min-h-12 rounded-xl border border-zinc-300 bg-white px-4 text-lg text-ink outline-none focus:border-cobalt focus:ring-4 focus:ring-blue-100"
              >
                <option value="DAY">Día</option>
                <option value="WEEK">Semana</option>
                <option value="MONTH">Mes</option>
              </select>
            </label>
            <label className="flex flex-col gap-2 text-base font-semibold text-ink">
              Fecha de referencia
              <input
                type="date"
                value={date}
                onChange={(event) => changeDate(event.target.value)}
                className="min-h-12 rounded-xl border border-zinc-300 bg-white px-4 text-lg text-ink outline-none focus:border-cobalt focus:ring-4 focus:ring-blue-100"
              />
            </label>
          </div>

          {loading && (
            <p role="status" className="mt-6 text-lg font-medium text-ink">
              Calculando…
            </p>
          )}

          {failed && !loading && (
            <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-base font-medium text-red-900">
              {messageFor(new TypeError('Failed to fetch'))}
            </p>
          )}

          {summary && !loading && (
            <>
              <p className="mt-6 text-base text-zinc-600">
                {PERIOD_LABEL[period]}: {summary.from} al {summary.to}
              </p>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Card
                  icon={<Clock size={22} />}
                  label="por atender"
                  value={String(summary.countByStatus.SCHEDULED ?? 0)}
                  to={detalleUrl(summary.from, summary.to, 'SCHEDULED', 'Por atender')}
                />
                <Card
                  icon={<Check size={22} />}
                  label="atendidas"
                  value={String(summary.countByStatus.ATTENDED ?? 0)}
                  to={detalleUrl(summary.from, summary.to, 'ATTENDED', 'Atendidas')}
                />
                <Card
                  icon={<X size={22} />}
                  label="canceladas"
                  value={String(summary.countByStatus.CANCELLED ?? 0)}
                  to={detalleUrl(summary.from, summary.to, 'CANCELLED', 'Canceladas')}
                />
                <Card
                  icon={<UserRoundX size={22} />}
                  label="no asistió"
                  value={String(summary.countByStatus.NO_SHOW ?? 0)}
                  to={detalleUrl(summary.from, summary.to, 'NO_SHOW', 'No asistió')}
                />
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <MoneyCard icon={<Wallet size={18} />} label="ganado" value={formatPrice(summary.earned)} />
                <MoneyCard icon={<Wallet size={18} />} label="por cobrar" value={formatPrice(summary.projected)} />
                <MoneyCard icon={<CircleAlert size={18} />} label="no percibido" value={formatPrice(summary.notCollected)} />
                <MoneyCard icon={<Wallet size={18} />} label="propinas" value={formatPrice(summary.tips)} />
              </div>

              {summary.topServices.length > 0 && (
                <section className="mt-6">
                  <h2 className="border-b-2 border-ink/10 pb-2 text-2xl font-semibold tracking-tight text-ink">
                    Servicios más pedidos
                  </h2>
                  <p className="mt-2 text-base text-zinc-600">
                    Toca un servicio para ver sus citas con clientas y precios.
                  </p>
                  <ol className="mt-3 flex flex-col gap-3">
                    {summary.topServices.map((service) => {
                      const max = Math.max(...summary.topServices.map((item) => item.count), 1)
                      const width = Math.round((service.count / max) * 100)
                      return (
                        <li key={service.serviceName}>
                          <Link
                            to={`/resumen/servicios?from=${summary.from}&to=${summary.to}&service=${encodeURIComponent(service.serviceName)}`}
                            className="group flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-4 shadow-sm transition-colors hover:border-cobalt sm:gap-4 sm:px-5"
                          >
                            <span className="w-32 shrink-0 truncate text-lg font-medium text-ink sm:w-48">
                              {service.serviceName}
                            </span>
                            <span className="relative h-4 min-w-0 flex-1 overflow-hidden rounded-full bg-mist" aria-hidden="true">
                              <motion.span
                                initial={{ width: 0 }}
                                animate={{ width: `${width}%` }}
                                transition={{ duration: 0.7, ease: 'easeOut' }}
                                className="absolute inset-y-0 left-0 rounded-full bg-linear-to-r from-cobalt to-blue-400 group-hover:from-cobalt-deep group-hover:to-cobalt"
                              />
                            </span>
                            <span className="shrink-0 text-right text-lg font-semibold tabular-nums text-ink group-hover:text-cobalt">
                              {service.count} {service.count === 1 ? 'vez' : 'veces'}
                            </span>
                            <ChevronRight
                              size={20}
                              className="shrink-0 text-zinc-400 transition-transform group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </Link>
                        </li>
                      )
                    })}
                  </ol>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  )
}
