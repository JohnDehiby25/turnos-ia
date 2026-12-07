const BOGOTA_TZ = 'America/Bogota'
// Colombia no usa horario de verano: el desfase con UTC es fijo.
const BOGOTA_OFFSET = '-05:00'

const isoDateFormatter = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: BOGOTA_TZ })
const dayLabelFormatter = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long', timeZone: BOGOTA_TZ })
const timeFormatter = new Intl.DateTimeFormat('es-CO', { hour: 'numeric', minute: '2-digit', timeZone: BOGOTA_TZ })
const assignedFormatter = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: BOGOTA_TZ,
})

const shortDateFormatter = new Intl.DateTimeFormat('es-CO', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: BOGOTA_TZ,
})

export function todayIso(now: Date = new Date()): string {
  return isoDateFormatter.format(now)
}

export function isoInDays(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return isoDateFormatter.format(date)
}

export function isoPlusDays(date: string, days: number): string {
  const parsed = new Date(`${date}T12:00:00Z`)
  parsed.setUTCDate(parsed.getUTCDate() + days)
  return parsed.toISOString().slice(0, 10)
}

export function isoOfInstant(instant: string): string {
  return isoDateFormatter.format(new Date(instant))
}

export function todayLabel(now: Date = new Date()): string {
  return dayLabelFormatter.format(now)
}

export function formatTime(iso: string): string {
  return timeFormatter.format(new Date(iso))
}

export function formatAssigned(iso: string): string {
  return assignedFormatter.format(new Date(iso))
}

export function formatShortDate(iso: string): string {
  return shortDateFormatter.format(new Date(iso))
}

export function bogotaInstant(date: string, time: string): string {
  return `${date}T${time}:00${BOGOTA_OFFSET}`
}

const hmFormatter = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: BOGOTA_TZ,
})

export function bogotaHm(iso: string): string {
  return hmFormatter.format(new Date(iso))
}
