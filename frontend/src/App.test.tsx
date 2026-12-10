import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from './api/client'
import { AuthProvider } from './auth/AuthProvider'
import { AppRoutes } from './App'

vi.mock('./api/client', async () => {
  const actual = await vi.importActual<typeof import('./api/client')>('./api/client')
  return {
    ...actual,
    api: {
      me: vi.fn(),
      login: vi.fn(),
      logout: vi.fn(),
      googleEnabled: vi.fn(),
      listAppointments: vi.fn(),
      changeAppointmentStatus: vi.fn(),
      rescheduleAppointment: vi.fn(),
      statsSummary: vi.fn(),
    },
  }
})

const usuaria = { username: 'admin', role: 'ADMIN' }
const operadora = { username: 'operadora', role: 'USER' }

function renderApp(path: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthProvider>,
  )
}

describe('panel de sesión', () => {
  beforeEach(() => {
    vi.mocked(api.me).mockRejectedValue(new ApiError(401, 'UNAUTHENTICATED', 'Necesitas iniciar sesión'))
    vi.mocked(api.googleEnabled).mockResolvedValue({ enabled: false })
    vi.mocked(api.listAppointments).mockResolvedValue([])
    vi.mocked(api.statsSummary).mockResolvedValue({
      from: '',
      to: '',
      countByStatus: {},
      earned: 0,
      projected: 0,
      notCollected: 0,
      tips: 0,
      topServices: [],
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('sinSesion_rutaProtegida_muestraLogin', async () => {
    renderApp('/')

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Hoy' })).toBeNull()
  })

  it('login_credencialesIncorrectas_muestraErrorYNoEntra', async () => {
    vi.mocked(api.login).mockRejectedValue(
      new ApiError(401, 'INVALID_CREDENTIALS', 'Usuario o clave incorrectos'),
    )
    renderApp('/login')

    fireEvent.change(await screen.findByLabelText('Usuario'), { target: { value: 'admin' } })
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'mala' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect((await screen.findByRole('alert')).textContent).toBe('Usuario o clave incorrectos')
    expect(screen.queryByRole('heading', { name: 'Hoy' })).toBeNull()
  })

  it('login_sinConexion_muestraMensajeDeRed', async () => {
    vi.mocked(api.login).mockRejectedValue(new TypeError('Failed to fetch'))
    renderApp('/login')

    fireEvent.change(await screen.findByLabelText('Usuario'), { target: { value: 'admin' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect((await screen.findByRole('alert')).textContent).toContain('No hay conexión con el servidor')
  })

  it('login_credencialesCorrectas_muestraHoy', async () => {
    vi.mocked(api.login).mockResolvedValue(usuaria)
    renderApp('/login')

    fireEvent.change(await screen.findByLabelText('Usuario'), { target: { value: ' admin ' } })
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'correcta' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('heading', { name: 'Hoy' })).toBeTruthy()
    expect(api.login).toHaveBeenCalledWith('admin', 'correcta')
  })

  it('sesionActiva_login_redirigeAHoy', async () => {
    vi.mocked(api.me).mockResolvedValue(usuaria)
    renderApp('/login')

    expect(await screen.findByRole('heading', { name: 'Hoy' })).toBeTruthy()
  })

  it('logout_sesionActiva_volveALogin', async () => {
    vi.mocked(api.me).mockResolvedValue(usuaria)
    vi.mocked(api.logout).mockResolvedValue(undefined)
    renderApp('/')

    fireEvent.click((await screen.findAllByRole('button', { name: 'Salir' }))[0])

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeTruthy()
    expect(api.logout).toHaveBeenCalledTimes(1)
  })

  it('logout_errorDelServidor_igualCierraSesionLocal', async () => {
    vi.mocked(api.me).mockResolvedValue(usuaria)
    vi.mocked(api.logout).mockRejectedValue(new TypeError('Failed to fetch'))
    renderApp('/')

    fireEvent.click((await screen.findAllByRole('button', { name: 'Salir' }))[0])

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeTruthy()
  })

  it('admin_veEnlacesDeGestion', async () => {
    vi.mocked(api.me).mockResolvedValue(usuaria)
    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Hoy' })).toBeTruthy()
    expect(screen.getAllByRole('link', { name: 'Precios' }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: 'Resumen' }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: 'Horario' }).length).toBeGreaterThan(0)
  })

  it('rolUsuario_noVeEnlacesDeGestion', async () => {
    vi.mocked(api.me).mockResolvedValue(operadora)
    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Hoy' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Precios' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Horario' })).toBeNull()
  })

  it('rolUsuario_entraARutaDeGestion_redirigeAHoy', async () => {
    vi.mocked(api.me).mockResolvedValue(operadora)
    renderApp('/precios')

    expect(await screen.findByRole('heading', { name: 'Hoy' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Precios' })).toBeNull()
  })
})
