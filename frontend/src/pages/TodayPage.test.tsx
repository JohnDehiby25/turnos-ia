import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError, type AppointmentFilter } from '../api/client'
import type { AppointmentResponse, StatsSummary } from '../api/types'
import { TodayPage } from './TodayPage'

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client')
  return {
    ...actual,
    api: { listAppointments: vi.fn(), changeAppointmentStatus: vi.fn(), rescheduleAppointment: vi.fn(), statsSummary: vi.fn() },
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

function resumen(overrides: Partial<StatsSummary>): StatsSummary {
  return {
    from: '2026-12-02',
    to: '2026-12-02',
    countByStatus: { SCHEDULED: 0, ATTENDED: 0, CANCELLED: 0, NO_SHOW: 0 },
    earned: 0,
    projected: 0,
    notCollected: 0,
    tips: 0,
    topServices: [],
    ...overrides,
  }
}

let hoy: AppointmentResponse[]
let proximos: AppointmentResponse[]

function renderPanel(state?: { message: string }) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/', state }]}>
      <TodayPage />
    </MemoryRouter>,
  )
}

async function abrirCita(nombre: string) {
  fireEvent.click(await screen.findByRole('button', { name: new RegExp(nombre) }))
}

describe('panel Hoy', () => {
  beforeEach(() => {
    hoy = []
    proximos = []
    vi.mocked(api.listAppointments).mockImplementation((filter: AppointmentFilter) =>
      Promise.resolve(filter.date ? hoy : proximos),
    )
    vi.mocked(api.statsSummary).mockResolvedValue(resumen({}))
    vi.mocked(api.changeAppointmentStatus).mockResolvedValue({} as never)
    vi.mocked(api.rescheduleAppointment).mockResolvedValue({} as never)
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('resumen_muestraContadoresYDineroDelDia', async () => {
    vi.mocked(api.statsSummary).mockResolvedValue(
      resumen({ countByStatus: { SCHEDULED: 2, ATTENDED: 1 }, earned: 150000, projected: 80000 }),
    )
    renderPanel()

    expect(await screen.findByText('por atender')).toBeTruthy()
    expect(screen.getByText('atendidas')).toBeTruthy()
    expect(screen.getByText('ganado hoy')).toBeTruthy()
    expect(screen.getByText('por cobrar')).toBeTruthy()
    expect(screen.getByText('2')).toBeTruthy()
    expect(screen.getByText('1')).toBeTruthy()
    expect(screen.getByText(/150\.000/)).toBeTruthy()
    expect(screen.getByText(/80\.000/)).toBeTruthy()
  })

  it('citasDeHoy_muestraHoraClienteServicioYEstadoConTexto', async () => {
    hoy = [
      cita({ id: 1, clientFirstName: 'Ana', clientLastName: 'Pérez', status: 'SCHEDULED' }),
      cita({ id: 2, clientFirstName: 'Luz', clientLastName: 'Gómez', serviceName: 'Cepillado', status: 'CANCELLED', start: '2026-12-02T18:00:00Z' }),
    ]
    renderPanel()

    const items = await screen.findAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0].textContent).toContain('Ana Pérez')
    expect(items[0].textContent).toContain('Mechas')
    expect(items[0].textContent).toContain('Por atender')
    expect(items[1].textContent).toContain('Luz Gómez')
    expect(items[1].textContent).toContain('Cancelada')
  })

  it('proximosDias_listaCitasPendientesConSuFecha', async () => {
    proximos = [cita({ id: 9, start: '2026-12-05T15:00:00Z' })]
    renderPanel()

    expect(await screen.findByText('Próximos días')).toBeTruthy()
    expect(screen.getByText('Ana Pérez')).toBeTruthy()
  })

  it('citaPorAtender_marcarAtendida_llamaALaApiYRecarga', async () => {
    hoy = [cita({ id: 7 })]
    renderPanel()

    await abrirCita('Ana Pérez')
    fireEvent.click(screen.getByRole('button', { name: 'Marcar atendida' }))

    expect(await screen.findByText('Ana Pérez quedó como atendida.')).toBeTruthy()
    expect(api.changeAppointmentStatus).toHaveBeenCalledWith(7, { status: 'ATTENDED' })
    expect(api.listAppointments).toHaveBeenCalledTimes(4)
  })

  it('citaPorAtender_marcarNoAsistio_llamaALaApi', async () => {
    hoy = [cita({ id: 7 })]
    renderPanel()

    await abrirCita('Ana Pérez')
    fireEvent.click(screen.getByRole('button', { name: 'No asistió' }))

    expect(await screen.findByText('Ana Pérez quedó como no asistió.')).toBeTruthy()
    expect(api.changeAppointmentStatus).toHaveBeenCalledWith(7, { status: 'NO_SHOW' })
  })

  it('cambiarHora_guardar_llamaRescheduleConHoraDeBogota', async () => {
    hoy = [cita({ id: 7 })]
    renderPanel()

    await abrirCita('Ana Pérez')
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar hora' }))
    fireEvent.change(screen.getByLabelText('Nueva hora'), { target: { value: '11:00' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar hora' }))

    expect(await screen.findByText(/Cita de Ana Pérez movida/)).toBeTruthy()
    expect(api.rescheduleAppointment).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ start: expect.stringMatching(/T11:00:00-05:00$/) }),
    )
  })

  it('cancelar_pideConfirmacionAntesDeLlamarALaApi', async () => {
    hoy = [cita({ id: 3 })]
    renderPanel()

    await abrirCita('Ana Pérez')
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar cita' }))

    expect(screen.getByText(/¿Cancelar la cita de Ana Pérez/)).toBeTruthy()
    expect(api.changeAppointmentStatus).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Sí, cancelar cita' }))
    await screen.findByRole('status')
    expect(api.changeAppointmentStatus).toHaveBeenCalledWith(3, { status: 'CANCELLED' })
  })

  it('cancelar_noVolver_noLlamaALaApi', async () => {
    hoy = [cita({ id: 3 })]
    renderPanel()

    await abrirCita('Ana Pérez')
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar cita' }))
    fireEvent.click(screen.getByRole('button', { name: 'No, volver' }))

    expect(screen.getByRole('button', { name: 'Marcar atendida' })).toBeTruthy()
    expect(api.changeAppointmentStatus).not.toHaveBeenCalled()
  })

  it('citaYaCancelada_noMuestraAcciones', async () => {
    hoy = [cita({ id: 4, status: 'CANCELLED' })]
    renderPanel()

    await abrirCita('Ana Pérez')

    expect(screen.queryByRole('button', { name: 'Marcar atendida' })).toBeNull()
    expect(screen.getByText('Esta cita ya no se puede cambiar.')).toBeTruthy()
  })

  it('errorAlCambiarEstado_muestraMensajeEnEspanol', async () => {
    hoy = [cita({ id: 5 })]
    vi.mocked(api.changeAppointmentStatus).mockRejectedValue(new ApiError(409, 'INVALID_STATUS_TRANSITION', 'x'))
    renderPanel()

    await abrirCita('Ana Pérez')
    fireEvent.click(screen.getByRole('button', { name: 'Marcar atendida' }))

    expect((await screen.findByRole('alert')).textContent).toBe('Esta cita ya no se puede cambiar.')
  })

  it('mensajeDeNuevaCita_seMuestraUnaVez', async () => {
    renderPanel({ message: 'Cita guardada para Ana Pérez a las 10:00.' })

    expect((await screen.findByText('Cita guardada para Ana Pérez a las 10:00.')).getAttribute('role')).toBe('status')
  })

  it('errorAlCargarHoy_reintentarRecupera', async () => {
    let falla = true
    vi.mocked(api.listAppointments).mockImplementation((filter: AppointmentFilter) => {
      if (filter.date && falla) {
        falla = false
        return Promise.reject(new TypeError('Failed to fetch'))
      }
      return Promise.resolve(filter.date ? hoy : proximos)
    })
    renderPanel()

    expect((await screen.findByRole('alert')).textContent).toContain('No pudimos cargar esta sección')
    fireEvent.click(screen.getByRole('button', { name: 'Intentar de nuevo' }))

    expect(await screen.findByText('No hay citas para hoy. Crea la primera con el botón de abajo.')).toBeTruthy()
  })

  it('diaSinCitas_muestraVaciosDeLasSecciones', async () => {
    renderPanel()

    expect(await screen.findByText('No hay citas para hoy. Crea la primera con el botón de abajo.')).toBeTruthy()
    expect(screen.getByText('No tienes citas pendientes en los próximos 14 días.')).toBeTruthy()
  })
})
