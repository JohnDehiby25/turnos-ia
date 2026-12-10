import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api/client'
import { RegistroPage } from './RegistroPage'

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client')
  return {
    ...actual,
    api: { listAdmins: vi.fn(), registerUser: vi.fn() },
  }
})

function renderRegistro() {
  return render(
    <MemoryRouter initialEntries={['/registro']}>
      <Routes>
        <Route path="/login" element={<p>Pantalla login</p>} />
        <Route path="/registro" element={<RegistroPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('pantalla de registro', () => {
  beforeEach(() => {
    vi.mocked(api.listAdmins).mockResolvedValue([{ id: 1, label: 'Salón de la Dueña' }])
    vi.mocked(api.registerUser).mockResolvedValue({
      id: 2,
      username: 'anaperez',
      displayName: 'Ana Pérez',
      email: 'ana@salon.com',
      role: 'USER',
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('registroConDatos_validos_creaLaCuentaYConfirma', async () => {
    renderRegistro()

    fireEvent.change(await screen.findByLabelText('Tu nombre'), { target: { value: 'Ana Pérez' } })
    fireEvent.change(screen.getByLabelText('Correo de Google'), { target: { value: 'ana@salon.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear mi cuenta' }))

    expect(await screen.findByText(/¡Cuenta creada!/)).toBeTruthy()
    expect(api.registerUser).toHaveBeenCalledWith({
      displayName: 'Ana Pérez',
      email: 'ana@salon.com',
      adminId: 1,
    })
  })

  it('registroConCorreoInvalido_muestraAvisoYSinLlamar', async () => {
    renderRegistro()

    fireEvent.change(await screen.findByLabelText('Tu nombre'), { target: { value: 'Ana' } })
    fireEvent.change(screen.getByLabelText('Correo de Google'), { target: { value: 'sin-arroba' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear mi cuenta' }))

    expect(screen.getByText(/correo válido/)).toBeTruthy()
    expect(api.registerUser).not.toHaveBeenCalled()
  })

  it('registroConErrorDelServidor_muestraElMensaje', async () => {
    vi.mocked(api.registerUser).mockRejectedValue(
      new (await import('../api/client')).ApiError(409, 'EMAIL_TAKEN', 'Ya hay una cuenta con ese correo'),
    )
    renderRegistro()

    fireEvent.change(await screen.findByLabelText('Tu nombre'), { target: { value: 'Ana' } })
    fireEvent.change(screen.getByLabelText('Correo de Google'), { target: { value: 'ana@salon.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear mi cuenta' }))

    expect(await screen.findByText(/Ya hay una cuenta/)).toBeTruthy()
  })
})
