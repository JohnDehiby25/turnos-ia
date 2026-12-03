import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from '../api/client'
import type { DayScheduleResponse, ServiceResponse } from '../api/types'
import { NewAppointmentPage } from './NewAppointmentPage'

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client')
  return {
    ...actual,
    api: { listServices: vi.fn(), createAppointment: vi.fn(), getDaySchedule: vi.fn(), freeSlots: vi.fn() },
  }
})

const mechas: ServiceResponse = { id: 1, name: 'Mechas', durationMin: 180, price: 150000 }

const abierto: DayScheduleResponse = {
  date: '2026-12-03',
  open: true,
  openTime: '09:00:00',
  closeTime: '18:00:00',
  lunchStart: '13:00:00',
  lunchEnd: '14:00:00',
  decided: true,
}

function renderForm(state?: { date?: string; time?: string; serviceTypeId?: string }) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/citas/nueva', state }]}>
      <Routes>
        <Route path="/" element={<p>Pantalla Hoy</p>} />
        <Route path="/citas/nueva" element={<NewAppointmentPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

async function llenarDatos(hora = '10:00') {
  fireEvent.change(await screen.findByLabelText('Nombre'), { target: { value: 'Ana' } })
  fireEvent.change(screen.getByLabelText('Apellido'), { target: { value: 'Pérez' } })
  fireEvent.change(screen.getByLabelText('Hora de inicio'), { target: { value: hora } })
  await screen.findByText(/^Ese día/)
}

describe('nueva cita', () => {
  beforeEach(() => {
    vi.mocked(api.listServices).mockResolvedValue([mechas])
    vi.mocked(api.createAppointment).mockResolvedValue({} as never)
    vi.mocked(api.getDaySchedule).mockResolvedValue(abierto)
    vi.mocked(api.freeSlots).mockResolvedValue([])
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('cargaServicios_preseleccionaPrimeroYPonePrecioDelServicio', async () => {
    renderForm()

    const servicio = (await screen.findByRole('radio', { name: /Mechas/ })) as HTMLInputElement
    expect(servicio.checked).toBe(true)
    expect((screen.getByLabelText('Precio (pesos)') as HTMLInputElement).value).toBe('150000')
  })

  it('horarioDelDia_muestraAperturaYAlmuerzo', async () => {
    renderForm()

    expect(await screen.findByText(/Ese día abrimos de 09:00 a 18:00\. Almuerzo de 13:00 a 14:00\./)).toBeTruthy()
  })

  it('guardar_enviaHoraDeBogotaYPrecioYVuelveAHoy', async () => {
    renderForm()
    await llenarDatos('10:00')

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cita' }))

    expect(await screen.findByText('Pantalla Hoy')).toBeTruthy()
    expect(api.createAppointment).toHaveBeenCalledWith(
      expect.objectContaining({
        firstName: 'Ana',
        lastName: 'Pérez',
        serviceTypeId: 1,
        price: 150000,
        start: expect.stringMatching(/T10:00:00-05:00$/),
      }),
    )
  })

  it('horaAntesDeAbrir_avisaLaHoraDeApertura_noLlamaALaApi', async () => {
    renderForm()
    await llenarDatos('07:00')

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cita' }))

    expect((await screen.findByRole('alert')).textContent).toContain('Ese día abrimos a las 09:00')
    expect(api.createAppointment).not.toHaveBeenCalled()
  })

  it('diaCerrado_avisaQueNoAbre_noLlamaALaApi', async () => {
    vi.mocked(api.getDaySchedule).mockResolvedValue({ ...abierto, open: false, openTime: null, closeTime: null, lunchStart: null, lunchEnd: null })
    renderForm()
    await llenarDatos('10:00')

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cita' }))

    expect((await screen.findByRole('alert')).textContent).toContain('El salón no abre ese día')
    expect(api.createAppointment).not.toHaveBeenCalled()
  })

  it('faltanDatos_noLlamaALaApiYAvisa', async () => {
    renderForm()
    await screen.findByRole('radio', { name: /Mechas/ })

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cita' }))

    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toContain('Escribe el nombre de la clienta.')
    expect(alerta.textContent).toContain('Elige la hora de inicio.')
    expect(api.createAppointment).not.toHaveBeenCalled()
  })

  it('servicioSinPrecioFijo_obligaAEscribirPrecio', async () => {
    vi.mocked(api.listServices).mockResolvedValue([{ id: 2, name: 'Detalle', durationMin: 30, price: null }])
    renderForm()
    await llenarDatos()

    expect((screen.getByLabelText('Precio (pesos)') as HTMLInputElement).value).toBe('')
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cita' }))

    expect((await screen.findByRole('alert')).textContent).toContain('Escribe el precio de la cita en pesos.')
    expect(api.createAppointment).not.toHaveBeenCalled()
  })

  it('horarioOcupado_muestraMensajeDelServidorYNoSale', async () => {
    vi.mocked(api.createAppointment).mockRejectedValue(
      new ApiError(409, 'APPOINTMENT_NOT_AVAILABLE', 'Ya hay otra cita en ese horario. Elige otra hora.'),
    )
    renderForm()
    await llenarDatos()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cita' }))

    expect((await screen.findByRole('alert')).textContent).toBe('Ya hay otra cita en ese horario. Elige otra hora.')
    expect(screen.queryByText('Pantalla Hoy')).toBeNull()
  })

  it('errorAlCargarServicios_avisaYNoMuestraFormulario', async () => {
    vi.mocked(api.listServices).mockRejectedValue(new TypeError('Failed to fetch'))
    renderForm()

    expect((await screen.findByRole('alert')).textContent).toContain('No pudimos cargar los servicios')
    expect(screen.queryByRole('button', { name: 'Guardar cita' })).toBeNull()
  })

  it('huecosLibres_muestraBotonesDeHora_yAlTocarSelecciona', async () => {
    vi.mocked(api.freeSlots).mockResolvedValue([
      { start: '2026-12-03T14:00:00Z', end: '2026-12-03T15:00:00Z' },
      { start: '2026-12-03T15:00:00Z', end: '2026-12-03T16:00:00Z' },
    ])
    renderForm()

    fireEvent.click(await screen.findByRole('button', { name: '09:00' }))

    expect((screen.getByLabelText('Hora de inicio') as HTMLInputElement).value).toBe('09:00')
  })

  it('sinHuecosLibres_avisaQueNoHay', async () => {
    renderForm()

    expect(await screen.findByText('No hay huecos libres ese día con ese servicio.')).toBeTruthy()
  })

  it('prefillDesdeDisponibilidad_poneFechaHoraYServicio', async () => {
    vi.mocked(api.listServices).mockResolvedValue([
      mechas,
      { id: 2, name: 'Cepillado', durationMin: 45, price: null },
    ])
    renderForm({ date: '2026-12-05', time: '11:00', serviceTypeId: '2' })

    expect((await screen.findByLabelText('Fecha') as HTMLInputElement).value).toBe('2026-12-05')
    expect((screen.getByLabelText('Hora de inicio') as HTMLInputElement).value).toBe('11:00')
    expect(((await screen.findByRole('radio', { name: /Cepillado/ })) as HTMLInputElement).checked).toBe(true)
  })
})
