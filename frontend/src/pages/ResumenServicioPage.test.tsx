import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api/client'
import type { AppointmentResponse } from '../api/types'
import { ResumenServicioPage } from './ResumenServicioPage'

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client')
  return {
    ...actual,
    api: { listAppointments: vi.fn() },
  }
})

function cita(overrides: Partial<AppointmentResponse>): AppointmentResponse {
  return {
    id: 1,
    clientFirstName: 'Ana',
    clientLastName: 'Pérez',
    clientPhone: '3001234567',
    serviceTypeId: 1,
    serviceName: 'Mechas',
    start: '2026-12-02T15:00:00Z',
    end: '2026-12-02T16:00:00Z',
    status: 'ATTENDED',
    priceCharged: 150000,
    createdAt: '2026-12-01T20:00:00Z',
    updatedAt: '2026-12-01T20:00:00Z',
    ...overrides,
  }
}

function renderServicio() {
  return render(
    <MemoryRouter initialEntries={['/resumen/servicios?from=2026-12-01&to=2026-12-31&service=Mechas']}>
      <Routes>
        <Route path="/resumen" element={<p>Pantalla Resumen</p>} />
        <Route path="/resumen/servicios" element={<ResumenServicioPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('pantalla de detalle por servicio', () => {
  beforeEach(() => {
    vi.mocked(api.listAppointments).mockResolvedValue([cita({}), cita({ id: 2, serviceName: 'Cepillado', priceCharged: 35000 })])
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('detalleServicio_muestraSoloLasCitasDeEseServicio', async () => {
    renderServicio()

    expect(await screen.findByText('Mechas')).toBeTruthy()
    expect(screen.getAllByText(/Ana Pérez/).length).toBe(1)
    expect(screen.getByText(/3001234567/)).toBeTruthy()
    expect(screen.getAllByText(/150\.000/).length).toBeGreaterThan(0)
    expect(screen.getByText('Atendida')).toBeTruthy()
    expect(api.listAppointments).toHaveBeenCalledWith({ from: '2026-12-01', to: '2027-01-01' })
  })

  it('detalleServicio_sumaElTotalDelPeriodo', async () => {
    renderServicio()

    expect((await screen.findByText(/Suma del período:/)).textContent).toContain('150.000')
  })

  it('detalleServicio_sinCitas_avisa', async () => {
    vi.mocked(api.listAppointments).mockResolvedValue([])
    renderServicio()

    expect(await screen.findByText(/No hay citas de este servicio/)).toBeTruthy()
  })

  it('detalleServicio_errorAlCargar_avisa', async () => {
    vi.mocked(api.listAppointments).mockRejectedValue(new TypeError('Failed to fetch'))
    renderServicio()

    expect((await screen.findByRole('alert')).textContent).toContain('No pudimos cargar las citas')
  })
})
