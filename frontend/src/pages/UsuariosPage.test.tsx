import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api/client'
import { UsuariosPage } from './UsuariosPage'

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client')
  return {
    ...actual,
    api: { listUsers: vi.fn(), createUser: vi.fn() },
  }
})

function renderUsuarios() {
  return render(
    <MemoryRouter initialEntries={['/usuarios']}>
      <Routes>
        <Route path="/" element={<p>Pantalla Hoy</p>} />
        <Route path="/usuarios" element={<UsuariosPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('pantalla de usuarios', () => {
  beforeEach(() => {
    vi.mocked(api.listUsers).mockResolvedValue([
      { id: 2, username: 'anaperez', displayName: 'Ana Pérez', email: 'ana@salon.com', role: 'USER' },
    ])
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('listaDeUsuarios_muestraNombreCorreoYRol', async () => {
    renderUsuarios()

    expect(await screen.findByText('Ana Pérez')).toBeTruthy()
    expect(screen.getByText('ana@salon.com')).toBeTruthy()
    expect(screen.getByText('Usuario')).toBeTruthy()
  })

  it('crearCuenta_enviaLosDatosYRefrescaLaLista', async () => {
    vi.mocked(api.createUser).mockResolvedValue({
      id: 3,
      username: 'luisa',
      displayName: 'Luisa Gómez',
      email: 'luisa@salon.com',
      role: 'USER',
    })
    renderUsuarios()
    await screen.findByText('Ana Pérez')

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Luisa Gómez' } })
    fireEvent.change(screen.getByLabelText('Correo de Google'), { target: { value: 'luisa@salon.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(await screen.findByText(/Cuenta creada/)).toBeTruthy()
    expect(api.createUser).toHaveBeenCalledWith({
      displayName: 'Luisa Gómez',
      email: 'luisa@salon.com',
      role: 'USER',
    })
    expect(api.listUsers).toHaveBeenCalledTimes(2)
  })

  it('listaSinUsuarios_muestraAviso', async () => {
    vi.mocked(api.listUsers).mockResolvedValue([])
    renderUsuarios()

    expect(await screen.findByText(/Todavía no hay usuarios/)).toBeTruthy()
  })

  it('errorAlCargar_avisa', async () => {
    vi.mocked(api.listUsers).mockRejectedValue(new TypeError('Failed to fetch'))
    renderUsuarios()

    expect(await screen.findByText(/No pudimos cargar los usuarios/)).toBeTruthy()
  })
})
