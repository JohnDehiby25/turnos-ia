import { ApiError } from '../api/client'

export const CONNECTION_ERROR = 'No hay conexión con el servidor. Intenta de nuevo.'
const UNKNOWN_ERROR = 'Algo salió mal. Intenta de nuevo.'

const MESSAGES: Record<string, string> = {
  APPOINTMENT_IN_PAST: 'No puedes agendar una hora que ya pasó.',
  APPOINTMENT_PRICE_REQUIRED: 'Escribe el precio de la cita.',
  APPOINTMENT_NOT_FOUND: 'Esa cita ya no existe. Se actualizará la lista.',
  INVALID_STATUS_TRANSITION: 'Esta cita ya no se puede cambiar.',
  APPOINTMENT_NOT_RESCHEDULABLE: 'Solo se puede cambiar la hora de una cita por atender.',
  SERVICE_NOT_FOUND: 'Ese servicio ya no está disponible. Elige otro.',
  CLIENT_PHONE_TAKEN: 'Ese teléfono ya pertenece a otro cliente. Revisa el número.',
  CLIENT_AMBIGUOUS: 'Hay varios clientes con ese nombre. Escribe el teléfono para distinguirlo.',
}

export function messageFor(error: unknown): string {
  if (error instanceof ApiError) return MESSAGES[error.code] ?? error.message ?? UNKNOWN_ERROR
  return CONNECTION_ERROR
}
