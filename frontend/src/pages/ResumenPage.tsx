import { BarChart3, Check, CircleAlert, Clock, UserRoundX, Wallet, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import type { StatsSummary } from '../api/types'
import { todayIso } from '../lib/bogota'
import { messageFor } from '../lib/messages'
import { formatPrice } from '../lib/services'

type Period = 'DAY' | 'WEEK' | 'MONTH'

const PERIOD_LABEL: Record<Period, string> = {
  DAY: 'Día',
  WEEK: 'Semana',
  MONTH: 'Mes',
}

function Card({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white px-5 py-4 shadow-sm">
      <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-cobalt">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="truncate text-2xl font-semibold tabular-nums text-ink">{value}</p>
        <p className="text-base text-zinc-600">{label}</p>
      </div>
    </div>
  )
}

export function ResumenPage() {
  const [period, setPeriod] = useState<Period>('DAY')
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
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Card icon={<Clock size={22} />} label="por atender" value={String(summary.countByStatus.SCHEDULED ?? 0)} />
                <Card icon={<Check size={22} />} label="atendidas" value={String(summary.countByStatus.ATTENDED ?? 0)} />
                <Card icon={<X size={22} />} label="canceladas" value={String(summary.countByStatus.CANCELLED ?? 0)} />
                <Card icon={<UserRoundX size={22} />} label="no asistió" value={String(summary.countByStatus.NO_SHOW ?? 0)} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Card icon={<Wallet size={22} />} label="ganado" value={formatPrice(summary.earned)} />
                <Card icon={<Wallet size={22} />} label="por cobrar" value={formatPrice(summary.projected)} />
                <Card icon={<CircleAlert size={22} />} label="no percibido" value={formatPrice(summary.notCollected)} />
                <Card icon={<Wallet size={22} />} label="propinas" value={formatPrice(summary.tips)} />
              </div>

              {summary.topServices.length > 0 && (
                <section className="mt-6">
                  <h2 className="border-b-2 border-ink/10 pb-2 text-2xl font-semibold tracking-tight text-ink">
                    Servicios más pedidos
                  </h2>
                  <ol className="mt-3 divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
                    {summary.topServices.map((service) => (
                      <li key={service.serviceName} className="flex items-center justify-between px-5 py-3">
                        <span className="text-lg font-medium text-ink">{service.serviceName}</span>
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-base font-semibold text-blue-800">
                          {service.count} {service.count === 1 ? 'vez' : 'veces'}
                        </span>
                      </li>
                    ))}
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
