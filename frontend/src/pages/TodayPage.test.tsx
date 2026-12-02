import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from '../api/client'
import type { AppointmentResponse } from '../api/types'
import { TodayPage } from './TodayPage'

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client')
  return {
    ...actual,
    api: { listAppointments: vi.fn(), changeAppointmentStatus: vi.fn() },
  }
})

function cita(overrides: Partial<AppointmentResponse>): AppointmentResponse {
  return {
    id: 1,
    clientFirstName: 'Ana',
    clientLastName: 'Pérez',
    clientPhone: null,
    serviceTypeId: 1,
    serviceName: 'Mechas',
    start: '2026-12-02T15:00:00Z',
    end: '2026-12-02T16:00:00Z',
    status: 'SCHEDULED',
    priceCharged: 150000,
    createdAt: '2026-12-01T20:00:00Z',
    updatedAt: '2026-12-01T20:00:00Z',
    ...overrides,
  }
}

function renderToday(state?: { message: string }) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/', state }]}>
      <TodayPage />
    </MemoryRouter>,
  )
}

async function abrirCita(nombre: string) {
  fireEvent.click(await screen.findByRole('button', { name: new RegExp(nombre) }))
}

describe('pantalla Hoy', () => {
  beforeEach(() => {
    vi.mocked(api.listAppointments).mockResolvedValue([])
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('cargaHoy_pideLasCitasDelDiaEnBogota', async () => {
    renderToday()

    await screen.findByText(/No hay turnos para hoy/)
    const [filtro] = vi.mocked(api.listAppointments).mock.calls[0]
    expect(filtro.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('nuevaCita_enlaceVaAlFormulario', async () => {
    renderToday()

    const enlace = await screen.findByRole('link', { name: 'Nueva cita' })
    expect(enlace.getAttribute('href')).toBe('/citas/nueva')
  })

  it('citasDelDia_muestraHoraClienteServicioYEstadoConTexto', async () => {
    vi.mocked(api.listAppointments).mockResolvedValue([
      cita({ id: 1, clientFirstName: 'Ana', clientLastName: 'Pérez', status: 'SCHEDULED' }),
      cita({ id: 2, clientFirstName: 'Luz', clientLastName: 'Gómez', serviceName: 'Cepillado', status: 'CANCELLED', start: '2026-12-02T18:00:00Z' }),
    ])
    renderToday()

    const items = await screen.findAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0].textContent).toContain('Ana Pérez')
    expect(items[0].textContent).toContain('Mechas')
    expect(items[0].textContent).toContain('Por atender')
    expect(items[1].textContent).toContain('Luz Gómez')
    expect(items[1].textContent).toContain('Cancelada')
  })

  it('citaPorAtender_marcarAtendida_llamaALaApiYRecarga', async () => {
    vi.mocked(api.listAppointments).mockResolvedValue([cita({ id: 7 })])
    vi.mocked(api.changeAppointmentStatus).mockResolvedValue(cita({ id: 7, status: 'ATTENDED' }))
    renderToday()

    await abrirCita('Ana Pérez')
    fireEvent.click(screen.getByRole('button', { name: 'Marcar atendida' }))

    expect((await screen.findByRole('status')).textContent).toContain('quedó como atendida')
    expect(api.changeAppointmentStatus).toHaveBeenCalledWith(7, { status: 'ATTENDED' })
    expect(api.listAppointments).toHaveBeenCalledTimes(2)
  })

  it('cancelar_pideConfirmacionAntesDeLlamarALaApi', async () => {
    vi.mocked(api.listAppointments).mockResolvedValue([cita({ id: 3 })])
    vi.mocked(api.changeAppointmentStatus).mockResolvedValue(cita({ id: 3, status: 'CANCELLED' }))
    renderToday()

    await abrirCita('Ana Pérez')
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar cita' }))

    expect(screen.getByText(/¿Cancelar la cita de Ana Pérez/)).toBeTruthy()
    expect(api.changeAppointmentStatus).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Sí, cancelar cita' }))
    await screen.findByRole('status')
    expect(api.changeAppointmentStatus).toHaveBeenCalledWith(3, { status: 'CANCELLED' })
  })

  it('cancelar_noVolver_noLlamaALaApi', async () => {
    vi.mocked(api.listAppointments).mockResolvedValue([cita({ id: 3 })])
    renderToday()

    await abrirCita('Ana Pérez')
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar cita' }))
    fireEvent.click(screen.getByRole('button', { name: 'No, volver' }))

    expect(screen.getByRole('button', { name: 'Marcar atendida' })).toBeTruthy()
    expect(api.changeAppointmentStatus).not.toHaveBeenCalled()
  })

  it('citaYaCancelada_noMuestraAcciones', async () => {
    vi.mocked(api.listAppointments).mockResolvedValue([cita({ id: 4, status: 'CANCELLED' })])
    renderToday()

    await abrirCita('Ana Pérez')

    expect(screen.queryByRole('button', { name: 'Marcar atendida' })).toBeNull()
    expect(screen.getByText('Esta cita ya no se puede cambiar.')).toBeTruthy()
  })

  it('errorAlCambiarEstado_muestraMensajeEnEspanol', async () => {
    vi.mocked(api.listAppointments).mockResolvedValue([cita({ id: 5 })])
    vi.mocked(api.changeAppointmentStatus).mockRejectedValue(new ApiError(409, 'INVALID_STATUS_TRANSITION', 'x'))
    renderToday()

    await abrirCita('Ana Pérez')
    fireEvent.click(screen.getByRole('button', { name: 'Marcar atendida' }))

    expect((await screen.findByRole('alert')).textContent).toBe('Esta cita ya no se puede cambiar.')
  })

  it('mensajeDeNuevaCita_seMuestraUnaVez', async () => {
    renderToday({ message: 'Cita guardada para Ana Pérez a las 10:00.' })

    expect((await screen.findByText('Cita guardada para Ana Pérez a las 10:00.')).getAttribute('role')).toBe('status')
  })

  it('errorAlCargar_reintentarVuelvePedirYMuestraCitas', async () => {
    vi.mocked(api.listAppointments)
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce([cita({ clientFirstName: 'Ana', clientLastName: 'Pérez' })])
    renderToday()

    expect((await screen.findByRole('alert')).textContent).toContain('No pudimos cargar los turnos')
    fireEvent.click(screen.getByRole('button', { name: 'Intentar de nuevo' }))

    expect(await screen.findByText('Ana Pérez')).toBeTruthy()
    expect(api.listAppointments).toHaveBeenCalledTimes(2)
  })

  it('errorApi_noMuestraCitasNiVacio', async () => {
    vi.mocked(api.listAppointments).mockRejectedValue(new ApiError(500, 'UNKNOWN', 'Error'))
    renderToday()

    await screen.findByRole('alert')
    expect(screen.queryByText(/No hay turnos para hoy/)).toBeNull()
    expect(screen.queryByRole('listitem')).toBeNull()
  })
})
