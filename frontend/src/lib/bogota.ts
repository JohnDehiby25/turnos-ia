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

export function todayIso(now: Date = new Date()): string {
  return isoDateFormatter.format(now)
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

export function bogotaInstant(date: string, time: string): string {
  return `${date}T${time}:00${BOGOTA_OFFSET}`
}
