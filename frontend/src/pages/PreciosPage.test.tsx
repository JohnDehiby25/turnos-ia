import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api/client'
import type { ServiceResponse } from '../api/types'
import { PreciosPage } from './PreciosPage'

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client')
  return {
    ...actual,
    api: { listServices: vi.fn(), updateServicePrice: vi.fn(), createService: vi.fn() },
  }
})

const mechas: ServiceResponse = { id: 1, name: 'Mechas', durationMin: 180, price: 150000 }
const detalle: ServiceResponse = { id: 2, name: 'Detalle', durationMin: 90, price: null }

function renderPrecios() {
  return render(
    <MemoryRouter initialEntries={['/precios']}>
      <Routes>
        <Route path="/" element={<p>Pantalla Hoy</p>} />
        <Route path="/precios" element={<PreciosPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('pantalla de precios', () => {
  beforeEach(() => {
    vi.mocked(api.listServices).mockResolvedValue([mechas, detalle])
    vi.mocked(api.updateServicePrice).mockResolvedValue({} as never)
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('listaServicios_muestraPrecioYPorConfirmar', async () => {
    renderPrecios()

    expect(await screen.findByText('Mechas')).toBeTruthy()
    expect(screen.getByText(/150\.000/)).toBeTruthy()
    expect(screen.getByText('Precio por confirmar')).toBeTruthy()
  })

  it('guardarPrecio_llamaLaApiConElNuevoValor', async () => {
    renderPrecios()
    await screen.findByText('Mechas')

    fireEvent.click(screen.getAllByRole('button', { name: 'Cambiar precio' })[0])
    fireEvent.change(screen.getByLabelText('Precio en pesos'), { target: { value: '80000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar precio' }))

    expect(await screen.findByText('Precio de Mechas guardado.')).toBeTruthy()
    expect(api.updateServicePrice).toHaveBeenCalledWith(1, { price: 80000 })
  })

  it('dejarPorConfirmar_llamaLaApiConNull', async () => {
    renderPrecios()
    await screen.findByText('Mechas')

    fireEvent.click(screen.getAllByRole('button', { name: 'Cambiar precio' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'Dejar "por confirmar"' }))

    expect(await screen.findByText('Precio de Mechas quedó como "por confirmar".')).toBeTruthy()
    expect(api.updateServicePrice).toHaveBeenCalledWith(1, { price: null })
  })

  it('precioInvalido_avisaYNoLlamaLaApi', async () => {
    renderPrecios()
    await screen.findByText('Mechas')

    fireEvent.click(screen.getAllByRole('button', { name: 'Cambiar precio' })[0])
    fireEvent.change(screen.getByLabelText('Precio en pesos'), { target: { value: '-5' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar precio' }))

    expect((await screen.findByRole('alert')).textContent).toContain('número entero')
    expect(api.updateServicePrice).not.toHaveBeenCalled()
  })

  it('errorAlCargar_avisaConReintento', async () => {
    vi.mocked(api.listServices).mockRejectedValue(new TypeError('Failed to fetch'))
    renderPrecios()

    expect((await screen.findByRole('alert')).textContent).toContain('No pudimos cargar los servicios')
    expect(screen.getByRole('button', { name: 'Intentar de nuevo' })).toBeTruthy()
  })

  it('crearServicio_conPrecio_llamaLaApiYRefresca', async () => {
    vi.mocked(api.createService).mockResolvedValue({ id: 3, name: 'Keratina', durationMin: 120, price: 90000 })
    renderPrecios()
    await screen.findByText('Mechas')

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Keratina' } })
    fireEvent.change(screen.getByLabelText('Duración (min)'), { target: { value: '120' } })
    fireEvent.change(screen.getByLabelText('Precio (opcional)'), { target: { value: '90000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear servicio' }))

    expect(await screen.findByText(/Keratina" creado/)).toBeTruthy()
    expect(api.createService).toHaveBeenCalledWith({ name: 'Keratina', durationMin: 120, price: 90000 })
    expect(api.listServices).toHaveBeenCalledTimes(2)
  })

  it('crearServicio_sinPrecio_enviaNullComoPorConfirmar', async () => {
    vi.mocked(api.createService).mockResolvedValue({ id: 3, name: 'Keratina', durationMin: 120, price: null })
    renderPrecios()
    await screen.findByText('Mechas')

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Keratina' } })
    fireEvent.change(screen.getByLabelText('Duración (min)'), { target: { value: '120' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear servicio' }))

    expect(await screen.findByText(/Keratina" creado/)).toBeTruthy()
    expect(api.createService).toHaveBeenCalledWith({ name: 'Keratina', durationMin: 120, price: null })
  })

  it('crearServicio_sinNombre_avisaYNoLlamaLaApi', async () => {
    renderPrecios()
    await screen.findByText('Mechas')

    fireEvent.change(screen.getByLabelText('Duración (min)'), { target: { value: '120' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear servicio' }))

    expect((await screen.findByRole('alert')).textContent).toContain('nombre del servicio')
    expect(api.createService).not.toHaveBeenCalled()
  })

  it('crearServicio_nombreDuplicado_muestraElErrorDelServidor', async () => {
    vi.mocked(api.createService).mockRejectedValue(
      new (await import('../api/client')).ApiError(409, 'SERVICE_NAME_TAKEN', 'Ya existe un servicio con ese nombre'),
    )
    renderPrecios()
    await screen.findByText('Mechas')

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Mechas' } })
    fireEvent.change(screen.getByLabelText('Duración (min)'), { target: { value: '120' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear servicio' }))

    expect(await screen.findByText(/Ya existe un servicio/)).toBeTruthy()
  })
})
