import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api/client'
import type { AppointmentResponse, StatsSummary } from '../api/types'
import { ResumenDetallePage } from './ResumenDetallePage'

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client')
  return {
    ...actual,
    api: { listAppointments: vi.fn(), statsSummary: vi.fn() },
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

function resumen(overrides: Partial<StatsSummary>): StatsSummary {
  return {
    from: '2026-12-02',
    to: '2026-12-02',
    countByStatus: { SCHEDULED: 0, ATTENDED: 1, CANCELLED: 0, NO_SHOW: 0 },
    earned: 150000,
    projected: 0,
    notCollected: 0,
    tips: 0,
    topServices: [],
    ...overrides,
  }
}

function renderDetalle() {
  return render(
    <MemoryRouter initialEntries={['/resumen/detalle?from=2026-12-02&to=2026-12-02&status=ATTENDED&label=Atendidas']}>
      <Routes>
        <Route path="/resumen" element={<p>Pantalla Resumen</p>} />
        <Route path="/resumen/detalle" element={<ResumenDetallePage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('pantalla de detalle del resumen', () => {
  beforeEach(() => {
    vi.mocked(api.listAppointments).mockResolvedValue([cita({})])
    vi.mocked(api.statsSummary).mockResolvedValue(resumen({}))
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('detalleAtendidas_muestraCadaCitaCompleta', async () => {
    renderDetalle()

    expect(await screen.findByText('Atendidas')).toBeTruthy()
    expect(screen.getByText(/Ana Pérez/)).toBeTruthy()
    expect(screen.getByText(/3001234567/)).toBeTruthy()
    expect(screen.getByText('Mechas')).toBeTruthy()
    expect(screen.getAllByText(/150\.000/).length).toBeGreaterThan(0)
    expect(screen.getByText(/Asignada el/)).toBeTruthy()
    expect(api.listAppointments).toHaveBeenCalledWith({ from: '2026-12-02', to: '2026-12-03', status: 'ATTENDED' })
    expect(api.statsSummary).toHaveBeenCalledWith({ from: '2026-12-02', to: '2026-12-02' })
  })

  it('detalleAtendidas_muestraElDineroGanadoDelEstado', async () => {
    renderDetalle()

    expect(await screen.findByText(/ganado: /)).toBeTruthy()
    expect(screen.getByText(/ganado: /).textContent).toContain('150.000')
  })

  it('detalleSinCitas_muestraAviso', async () => {
    vi.mocked(api.listAppointments).mockResolvedValue([])
    renderDetalle()

    expect(await screen.findByText(/No hay citas con este estado/)).toBeTruthy()
  })

  it('detalleErrorAlCargar_avisa', async () => {
    vi.mocked(api.listAppointments).mockRejectedValue(new TypeError('Failed to fetch'))
    renderDetalle()

    expect((await screen.findByRole('alert')).textContent).toContain('No pudimos cargar las citas')
  })
})
