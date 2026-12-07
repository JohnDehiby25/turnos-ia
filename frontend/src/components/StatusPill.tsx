import { Check, CircleAlert, Clock, X, type LucideIcon } from 'lucide-react'
import type { AppointmentStatus } from '../api/types'

const STATUS: Record<AppointmentStatus, { label: string; icon: LucideIcon; className: string }> = {
  SCHEDULED: { label: 'Por atender', icon: Clock, className: 'bg-blue-50 text-blue-800 ring-blue-200' },
  ATTENDED: { label: 'Atendida', icon: Check, className: 'bg-green-50 text-green-800 ring-green-200' },
  CANCELLED: { label: 'Cancelada', icon: X, className: 'bg-red-50 text-red-800 ring-red-200' },
  NO_SHOW: { label: 'No asistió', icon: CircleAlert, className: 'bg-zinc-100 text-zinc-700 ring-zinc-300' },
}

export function StatusPill({ status }: { status: AppointmentStatus }) {
  const config = STATUS[status]
  const Icon = config.icon
  return (
    <span
      className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ring-1 ring-inset ${config.className}`}
    >
      <Icon size={16} strokeWidth={2.5} aria-hidden="true" />
      {config.label}
    </span>
  )
}
