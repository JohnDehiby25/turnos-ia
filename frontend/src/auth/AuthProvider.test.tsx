import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from '../App'
import { AuthProvider } from './AuthProvider'

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('expiración de sesión', () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    fetchMock = vi.fn(async (url: string) => {
      if (url === '/api/auth/me') return json({ username: 'admin', role: 'ADMIN' })
      if (url.startsWith('/api/appointments')) return json({ code: 'INTERNAL', message: 'Error' }, 500)
      if (url.startsWith('/api/stats/summary')) {
        const llamadas = fetchMock.mock.calls.filter(([u]) => String(u).startsWith('/api/stats/summary')).length
        return llamadas === 1
          ? json({ code: 'INTERNAL', message: 'Error' }, 500)
          : json({ code: 'UNAUTHENTICATED', message: 'Necesitas iniciar sesión' }, 401)
      }
      return json({ code: 'NOT_FOUND', message: url }, 404)
    })
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('sesionCaducaConLaAppAbierta_alReintentar401_volveALogin', async () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/']}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>,
    )

    expect(await screen.findByRole('heading', { name: 'Hoy' })).toBeTruthy()
    fireEvent.click((await screen.findAllByRole('button', { name: 'Intentar de nuevo' }))[0])

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Hoy' })).toBeNull()
  })
})
