import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api/client'
import type { FreeSlotResponse, ServiceResponse } from '../api/types'
import { DisponibilidadPage } from './DisponibilidadPage'

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client')
  return {
    ...actual,
    api: { listServices: vi.fn(), freeSlots: vi.fn() },
  }
})

const mechas: ServiceResponse = { id: 1, name: 'Mechas', durationMin: 180, price: 150000 }

function NuevaStub() {
  const location = useLocation()
  const state = location.state as { date?: string; time?: string; serviceTypeId?: string } | null
  return <p>{`prefill: ${state?.date} ${state?.time} ${state?.serviceTypeId}`}</p>
}

function renderDisponibilidad() {
  return render(
    <MemoryRouter initialEntries={['/disponibilidad']}>
      <Routes>
        <Route path="/" element={<p>Pantalla Hoy</p>} />
        <Route path="/citas/nueva" element={<NuevaStub />} />
        <Route path="/disponibilidad" element={<DisponibilidadPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

function hueco(diaHora: string, duracionHoras = 1): FreeSlotResponse {
  const start = new Date(diaHora)
  const end = new Date(start.getTime() + duracionHoras * 3600_000)
  return { start: start.toISOString(), end: end.toISOString() }
}

describe('pantalla de disponibilidad', () => {
  beforeEach(() => {
    vi.mocked(api.listServices).mockResolvedValue([mechas])
    vi.mocked(api.freeSlots).mockResolvedValue([])
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('cargaHuecos_losAgrupaPorDia', async () => {
    vi.mocked(api.freeSlots).mockResolvedValue([
      hueco('2026-12-03T14:00:00Z'),
      hueco('2026-12-03T15:00:00Z'),
      hueco('2026-12-05T14:00:00Z'),
    ])
    renderDisponibilidad()

    expect(await screen.findByText(/3 de dic/)).toBeTruthy()
    expect(screen.getByText(/5 de dic/)).toBeTruthy()
    expect(screen.getAllByRole('button', { name: '09:00' })).toHaveLength(2)
  })

  it('tocarHueco_navegaANuevaCitaConPrefill', async () => {
    vi.mocked(api.freeSlots).mockResolvedValue([hueco('2026-12-03T14:00:00Z')])
    renderDisponibilidad()

    fireEvent.click(await screen.findByRole('button', { name: '09:00' }))

    expect(await screen.findByText('prefill: 2026-12-03 09:00 1')).toBeTruthy()
  })

  it('sinHuecos_muestraMensajeVacio', async () => {
    renderDisponibilidad()

    expect(await screen.findByText('No hay huecos libres en ese rango con ese servicio.')).toBeTruthy()
  })

  it('errorAlBuscar_avisaConMensaje', async () => {
    vi.mocked(api.freeSlots).mockRejectedValue(new TypeError('Failed to fetch'))
    renderDisponibilidad()

    expect((await screen.findByRole('alert')).textContent).toContain('No pudimos buscar huecos')
  })
})
