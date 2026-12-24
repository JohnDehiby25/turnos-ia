import { BarChart3, Check, ChevronRight, CircleAlert, Clock, UserRoundX, Wallet, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { api } from '../api/client'
import type { AppointmentStatus, StatsSummary } from '../api/types'
import { formatShortDate, isoOfInstant, isoPlusDays, todayIso } from '../lib/bogota'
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
        className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white px-5 py-5 shadow-sm transition-colors hover:border-cobalt"
      >
        {content}
      </Link>
    )
  }
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white px-5 py-5 shadow-sm">
      {content}
    </div>
  )
}

function MoneyCard({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white px-5 py-5 shadow-sm">
      <p className="flex items-center gap-2 text-base text-zinc-600">
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-cobalt">
          {icon}
        </span>
        {label}
      </p>
      <p className="mt-3 break-words text-2xl font-semibold leading-tight tabular-nums text-ink">{value}</p>
    </div>
  )
}

/**
 * Gráfico de barras estadístico: muestra los picos y valles de la cantidad de
 * citas por servicio. Cada barra es clicable y abre el detalle del servicio.
 */
function ServiceBarChart({
  services,
  onSelect,
}: {
  services: { serviceName: string; count: number }[]
  onSelect: (serviceName: string) => void
}) {
  const max = Math.max(...services.map((service) => service.count), 1)

  return (
    <div className="mt-6 flex gap-4">
      <div
        className="flex h-44 flex-col justify-between text-right text-sm tabular-nums text-zinc-500"
        aria-hidden="true"
      >
        <span>{max}</span>
        <span>{Math.round(max / 2)}</span>
        <span>0</span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="relative h-44">
          <div className="absolute inset-x-0 top-0 border-t border-dashed border-zinc-200" aria-hidden="true" />
          <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-zinc-200" aria-hidden="true" />
          <div className="absolute inset-x-0 bottom-0 border-t border-zinc-300" aria-hidden="true" />

          <div className="absolute inset-0 flex items-end gap-3 sm:gap-5">
            {services.map((service) => {
              const height = Math.max(4, Math.round((service.count / max) * 100))
              return (
                <button
                  key={service.serviceName}
                  type="button"
                  onClick={() => onSelect(service.serviceName)}
                  className="group relative flex h-full min-w-0 flex-1 items-end justify-center"
                  aria-label={`${service.serviceName}: ${service.count} ${service.count === 1 ? 'vez' : 'veces'}`}
                >
                  <motion.span
                    initial={{ height: 0 }}
                    animate={{ height: `${height}%` }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                    className="w-full max-w-14 rounded-t-lg bg-linear-to-t from-cobalt-deep to-cobalt transition-colors group-hover:from-cobalt group-hover:to-blue-400 group-focus-visible:from-cobalt group-focus-visible:to-blue-400"
                  />
                  <span
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-sm font-semibold tabular-nums text-ink"
                    style={{ bottom: `calc(${height}% + 0.25rem)` }}
                  >
                    {service.count}
                  </span>
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-3 py-1.5 text-sm font-semibold text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                  >
                    {service.serviceName}: {service.count} {service.count === 1 ? 'cita' : 'citas'}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-3 flex gap-3 sm:gap-5">
          {services.map((service) => (
            <span key={service.serviceName} className="min-w-0 flex-1 truncate text-center text-sm text-zinc-600">
              {service.serviceName}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

/**
 * Diagrama de puntos con forma de montaña (área): cuántas citas hubo cada día
 * del período. Pasa el cursor por los puntos para ver el detalle de cada día.
 */
function ActivityAreaChart({ series }: { series: { date: string; count: number }[] }) {
  const WIDTH = 320
  const HEIGHT = 170
  const PAD_X = 12
  const PAD_TOP = 14
  const PAD_BOTTOM = 8
  const max = Math.max(...series.map((point) => point.count), 1)
  const innerWidth = WIDTH - PAD_X * 2
  const innerHeight = HEIGHT - PAD_TOP - PAD_BOTTOM

  const x = (index: number) => (series.length === 1 ? WIDTH / 2 : PAD_X + (index / (series.length - 1)) * innerWidth)
  const y = (count: number) => HEIGHT - PAD_BOTTOM - (count / max) * innerHeight

  const line = series.map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(index)} ${y(point.count)}`).join(' ')
  const area = `${line} L ${x(series.length - 1)} ${HEIGHT - PAD_BOTTOM} L ${x(0)} ${HEIGHT - PAD_BOTTOM} Z`
  const label = (date: string) => formatShortDate(`${date}T12:00:00Z`)

  return (
    <div className="mt-6 flex gap-4">
      <div
        className="flex flex-col justify-between text-right text-sm tabular-nums text-zinc-500"
        style={{ height: 170 }}
        aria-hidden="true"
      >
        <span>{max}</span>
        <span>{Math.round(max / 2)}</span>
        <span>0</span>
      </div>

      <div className="min-w-0 flex-1">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="h-44 w-full"
          role="img"
          aria-label="Citas por día en el período"
        >
          <defs>
            <linearGradient id="area-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <motion.path
            d={area}
            fill="url(#area-fill)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
          />
          <motion.path
            d={line}
            fill="none"
            stroke="#2563eb"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
          {series.map((point, index) => (
            <g key={point.date} className="cursor-pointer">
              <circle cx={x(index)} cy={y(point.count)} r={4.5} fill="#2563eb" stroke="#ffffff" strokeWidth={2} />
              <title>{`${label(point.date)}: ${point.count} ${point.count === 1 ? 'cita' : 'citas'}`}</title>
            </g>
          ))}
        </svg>
        <div className="mt-3 flex justify-between text-sm text-zinc-600">
          <span>{label(series[0].date)}</span>
          {series.length > 2 && <span>{label(series[Math.floor(series.length / 2)].date)}</span>}
          <span>{label(series[series.length - 1].date)}</span>
        </div>
      </div>
    </div>
  )
}

export function ResumenPage() {
  const navigate = useNavigate()
  // El período por defecto es "Mes": así el dinero de todas las citas recientes
  // aparece de una, sin confundirse por la fecha de referencia.
  const [period, setPeriod] = useState<Period>('MONTH')
  const [date, setDate] = useState(() => todayIso())
  const [summary, setSummary] = useState<StatsSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [daily, setDaily] = useState<{ date: string; count: number }[] | null>(null)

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

  useEffect(() => {
    if (!summary) return
    let active = true
    api
      .listAppointments({ from: summary.from, to: isoPlusDays(summary.to, 1) })
      .then((list) => {
        if (!active) return
        const counts = new Map<string, number>()
        for (const appointment of list) {
          const day = isoOfInstant(appointment.start)
          counts.set(day, (counts.get(day) ?? 0) + 1)
        }
        const days: { date: string; count: number }[] = []
        for (let current = summary.from; current <= summary.to; current = isoPlusDays(current, 1)) {
          days.push({ date: current, count: counts.get(current) ?? 0 })
        }
        setDaily(days)
      })
      .catch(() => {
        if (active) setDaily(null)
      })
    return () => {
      active = false
    }
  }, [summary])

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

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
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
              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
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
              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <MoneyCard icon={<Wallet size={18} />} label="ganado" value={formatPrice(summary.earned)} />
                <MoneyCard icon={<Wallet size={18} />} label="por cobrar" value={formatPrice(summary.projected)} />
                <MoneyCard icon={<CircleAlert size={18} />} label="no percibido" value={formatPrice(summary.notCollected)} />
                <MoneyCard icon={<Wallet size={18} />} label="propinas" value={formatPrice(summary.tips)} />
              </div>

              {summary.topServices.length > 0 && (
                <section className="mt-8">
                  <h2 className="border-b-2 border-ink/10 pb-2 text-2xl font-semibold tracking-tight text-ink">
                    Servicios más pedidos
                  </h2>
                  <p className="mt-3 text-base text-zinc-600">
                    Toca una barra para ver las citas de ese servicio con clientas y precios.
                  </p>
                  <ServiceBarChart
                    services={summary.topServices}
                    onSelect={(serviceName) =>
                      navigate(
                        `/resumen/servicios?from=${summary.from}&to=${summary.to}&service=${encodeURIComponent(serviceName)}`,
                      )
                    }
                  />
                </section>
              )}

              <section className="mt-8">
                <h2 className="border-b-2 border-ink/10 pb-2 text-2xl font-semibold tracking-tight text-ink">
                  Citas por día
                </h2>
                <p className="mt-3 text-base text-zinc-600">
                  La montaña muestra los días con más citas; pasa el cursor por los puntos para ver el detalle de cada
                  día.
                </p>

                {daily === null && (
                  <p role="status" className="mt-6 text-lg font-medium text-ink">
                    Cargando actividad…
                  </p>
                )}

                {daily !== null && daily.every((point) => point.count === 0) && (
                  <p className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white p-5 text-center text-lg font-medium text-ink">
                    No hay citas en este período.
                  </p>
                )}

                {daily !== null && daily.some((point) => point.count > 0) && <ActivityAreaChart series={daily} />}
              </section>
            </>
          )}
        </div>
      </div>
    </main>
  )
}
