import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from '../api/client'
import type { ServiceResponse } from '../api/types'
import { NewAppointmentPage } from './NewAppointmentPage'

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client')
  return {
    ...actual,
    api: { listServices: vi.fn(), createAppointment: vi.fn() },
  }
})

const mechas: ServiceResponse = { id: 1, name: 'Mechas', durationMin: 120, price: 150000 }

function renderForm() {
  return render(
    <MemoryRouter initialEntries={['/citas/nueva']}>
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
}

describe('nueva cita', () => {
  beforeEach(() => {
    vi.mocked(api.listServices).mockResolvedValue([mechas])
    vi.mocked(api.createAppointment).mockResolvedValue({} as never)
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('cargaServicios_preseleccionaPrimeroYPonePrecioDelServicio', async () => {
    renderForm()

    expect(((await screen.findByLabelText('Servicio')) as HTMLSelectElement).value).toBe('1')
    expect((screen.getByLabelText('Precio (pesos)') as HTMLInputElement).value).toBe('150000')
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

  it('faltanDatos_noLlamaALaApiYAvisa', async () => {
    renderForm()
    await screen.findByLabelText('Servicio')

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

  it('horarioOcupado_muestraMensajeYNoSale', async () => {
    vi.mocked(api.createAppointment).mockRejectedValue(new ApiError(409, 'APPOINTMENT_NOT_AVAILABLE', 'x'))
    renderForm()
    await llenarDatos()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cita' }))

    expect((await screen.findByRole('alert')).textContent).toBe('Ese horario ya está ocupado. Elige otra hora.')
    expect(screen.queryByText('Pantalla Hoy')).toBeNull()
  })

  it('errorAlCargarServicios_avisaYNoMuestraFormulario', async () => {
    vi.mocked(api.listServices).mockRejectedValue(new TypeError('Failed to fetch'))
    renderForm()

    expect((await screen.findByRole('alert')).textContent).toContain('No pudimos cargar los servicios')
    expect(screen.queryByRole('button', { name: 'Guardar cita' })).toBeNull()
  })
})
