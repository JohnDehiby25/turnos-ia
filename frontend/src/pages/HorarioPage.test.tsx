import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api/client'
import type { DayScheduleResponse } from '../api/types'
import { HorarioPage } from './HorarioPage'

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client')
  return {
    ...actual,
    api: { getDaySchedule: vi.fn(), saveDaySchedule: vi.fn(), deleteDaySchedule: vi.fn() },
  }
})

function dia(date: string, open: boolean, decidido: boolean): DayScheduleResponse {
  return {
    date,
    open,
    openTime: open ? '07:00:00' : null,
    closeTime: open ? '18:00:00' : null,
    lunchStart: null,
    lunchEnd: null,
    decided: decidido,
  }
}

function renderHorario() {
  return render(
    <MemoryRouter initialEntries={['/horario']}>
      <Routes>
        <Route path="/" element={<p>Pantalla Hoy</p>} />
        <Route path="/horario" element={<HorarioPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('pantalla de horario', () => {
  beforeEach(() => {
    vi.mocked(api.getDaySchedule).mockImplementation((date: string) =>
      Promise.resolve(dia(date, false, false)),
    )
    vi.mocked(api.saveDaySchedule).mockResolvedValue({} as never)
    vi.mocked(api.deleteDaySchedule).mockResolvedValue(undefined)
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('cargaDias_diaSinDefinir_muestraEstadoSinDefinir', async () => {
    renderHorario()

    expect(await screen.findByRole('heading', { name: 'Horario' })).toBeTruthy()
    expect(screen.getAllByText('Sin definir').length).toBeGreaterThan(0)
  })

  it('diaAbierto_muestraLasHorasDelDia', async () => {
    vi.mocked(api.getDaySchedule).mockImplementation((date: string) => {
      const today = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'America/Bogota' }).format(new Date())
      return Promise.resolve(date === today ? dia(date, true, true) : dia(date, false, false))
    })
    renderHorario()

    expect(await screen.findByText(/Abre a las 7:00 a\. m\. y cierra a las 6:00 p\. m\./)).toBeTruthy()
  })

  it('definirHorario_guardar_llamaApiConHoras', async () => {
    renderHorario()
    await screen.findByRole('heading', { name: 'Horario' })

    fireEvent.click(screen.getAllByRole('button', { name: 'Definir horario' })[0])
    fireEvent.change(await screen.findByLabelText('Abre'), { target: { value: '07:00' } })
    fireEvent.change(screen.getByLabelText('Cierra'), { target: { value: '20:00' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar horario' }))

    await screen.findByRole('heading', { name: 'Horario' })
    expect(api.saveDaySchedule).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ open: true, openTime: '07:00', closeTime: '20:00' }),
    )
  })

  it('cerrarDia_llamaApiConOpenFalse', async () => {
    renderHorario()
    await screen.findByRole('heading', { name: 'Horario' })

    fireEvent.click(screen.getAllByRole('button', { name: 'Definir horario' })[0])
    fireEvent.click(await screen.findByRole('button', { name: 'Cerrar ese día' }))

    await screen.findByRole('heading', { name: 'Horario' })
    expect(api.saveDaySchedule).toHaveBeenCalledWith(expect.any(String), { open: false })
  })

  it('quitarDecision_llamaDelete', async () => {
    vi.mocked(api.getDaySchedule).mockImplementation((date: string) => Promise.resolve(dia(date, false, true)))
    renderHorario()
    await screen.findByRole('heading', { name: 'Horario' })

    fireEvent.click(screen.getAllByRole('button', { name: 'Quitar decisión' })[0])

    await screen.findByRole('heading', { name: 'Horario' })
    expect(api.deleteDaySchedule).toHaveBeenCalledWith(expect.any(String))
  })
})
