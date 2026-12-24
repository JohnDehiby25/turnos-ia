import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api/client'
import type { AppointmentResponse, StatsSummary } from '../api/types'
import { ResumenPage } from './ResumenPage'

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client')
  return {
    ...actual,
    api: { statsSummary: vi.fn(), listAppointments: vi.fn() },
  }
})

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
    status: 'ATTENDED',
    priceCharged: 150000,
    createdAt: '2026-12-01T20:00:00Z',
    updatedAt: '2026-12-01T20:00:00Z',
    ...overrides,
  }
}

function renderResumen() {
  return render(
    <MemoryRouter initialEntries={['/resumen']}>
      <Routes>
        <Route path="/" element={<p>Pantalla Hoy</p>} />
        <Route path="/resumen" element={<ResumenPage />} />
        <Route path="/resumen/detalle" element={<p>Pantalla detalle</p>} />
        <Route path="/resumen/servicios" element={<p>Pantalla servicio</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('pantalla de resumen', () => {
  beforeEach(() => {
    vi.mocked(api.statsSummary).mockResolvedValue(resumen({}))
    vi.mocked(api.listAppointments).mockResolvedValue([])
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('resumenDelDia_muestraContadoresYDinero', async () => {
    vi.mocked(api.statsSummary).mockResolvedValue(
      resumen({
        countByStatus: { SCHEDULED: 2, ATTENDED: 1, CANCELLED: 1 },
        earned: 150000,
        projected: 80000,
        notCollected: 50000,
        tips: 10000,
      }),
    )
    renderResumen()

    expect(await screen.findByText('atendidas')).toBeTruthy()
    expect(screen.getByText('ganado')).toBeTruthy()
    expect(screen.getByText('por cobrar')).toBeTruthy()
    expect(screen.getByText('no percibido')).toBeTruthy()
    expect(screen.getByText('propinas')).toBeTruthy()
    expect(screen.getByText(/150\.000/)).toBeTruthy()
    expect(screen.getByText(/80\.000/)).toBeTruthy()
  })

  it('serviciosMasPedidos_muestraBarrasConCantidades', async () => {
    vi.mocked(api.statsSummary).mockResolvedValue(
      resumen({ topServices: [{ serviceName: 'Mechas', count: 3 }, { serviceName: 'Cepillado', count: 1 }] }),
    )
    renderResumen()

    expect(await screen.findByText('Servicios más pedidos')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Mechas: 3 veces/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Cepillado: 1 vez/ })).toBeTruthy()
    expect(screen.getByText('Mechas')).toBeTruthy()
    expect(screen.getByText('Cepillado')).toBeTruthy()
  })

  it('tocarBarraDeServicio_abreElDetalleDelServicio', async () => {
    vi.mocked(api.statsSummary).mockResolvedValue(
      resumen({ topServices: [{ serviceName: 'Mechas', count: 3 }] }),
    )
    renderResumen()

    fireEvent.click(await screen.findByRole('button', { name: /Mechas/ }))

    expect(await screen.findByText('Pantalla servicio')).toBeTruthy()
  })

  it('cambiarPeriodo_vuelveAPedirElResumen', async () => {
    renderResumen()
    await screen.findByText('atendidas')

    fireEvent.change(screen.getByLabelText('Período'), { target: { value: 'WEEK' } })

    expect(await screen.findByText('atendidas')).toBeTruthy()
    expect(api.statsSummary).toHaveBeenCalledWith(expect.objectContaining({ period: 'WEEK' }))
  })

  it('abrirResumen_pideElMesPorDefecto', async () => {
    renderResumen()
    await screen.findByText('atendidas')

    expect(api.statsSummary).toHaveBeenCalledWith(expect.objectContaining({ period: 'MONTH' }))
  })

  it('errorAlCargar_avisa', async () => {
    vi.mocked(api.statsSummary).mockRejectedValue(new TypeError('Failed to fetch'))
    renderResumen()

    expect((await screen.findByRole('alert')).textContent).toContain('No hay conexión con el servidor')
  })

  it('tocarTarjetaDeEstado_abreLaVistaDetallada', async () => {
    renderResumen()

    fireEvent.click(await screen.findByRole('link', { name: /atendidas/ }))

    expect(await screen.findByText('Pantalla detalle')).toBeTruthy()
  })

  it('citaspordia_conCitas_muestraElDiagramaDePuntos', async () => {
    vi.mocked(api.statsSummary).mockResolvedValue(resumen({ from: '2026-12-02', to: '2026-12-03' }))
    vi.mocked(api.listAppointments).mockResolvedValue([
      cita({ id: 1, start: '2026-12-02T15:00:00Z' }),
      cita({ id: 2, start: '2026-12-03T15:00:00Z' }),
    ])
    const { container } = renderResumen()

    expect(await screen.findByText('Citas por día')).toBeTruthy()
    const chart = await waitFor(() => {
      const found = container.querySelector('svg[aria-label="Citas por día en el período"]')
      if (!found) throw new Error('el gráfico aún no aparece')
      return found
    })
    expect(chart.querySelectorAll('circle').length).toBe(2)
  })

  it('citaspordia_sinCitas_muestraAviso', async () => {
    renderResumen()

    expect(await screen.findByText(/No hay citas en este período/)).toBeTruthy()
  })
})
