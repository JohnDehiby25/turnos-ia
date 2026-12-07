import { afterEach, describe, expect, it, vi } from 'vitest'
import { registerServiceWorker } from './registerServiceWorker'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('registerServiceWorker', () => {
  it('registerServiceWorker_enProduccion_registraElSwEnLaRaiz', async () => {
    vi.stubEnv('PROD', true)
    const register = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { serviceWorker: { register } })
    await registerServiceWorker()
    expect(register).toHaveBeenCalledWith('/sw.js')
  })

  it('registerServiceWorker_enDesarrollo_noRegistraNada', () => {
    vi.stubEnv('PROD', false)
    const register = vi.fn()
    vi.stubGlobal('navigator', { serviceWorker: { register } })
    expect(registerServiceWorker()).toBeUndefined()
    expect(register).not.toHaveBeenCalled()
  })

  it('registerServiceWorker_registroFallido_noRompeLaApp', async () => {
    vi.stubEnv('PROD', true)
    const register = vi.fn().mockRejectedValue(new Error('sin soporte'))
    vi.stubGlobal('navigator', { serviceWorker: { register } })
    await expect(registerServiceWorker()).resolves.toBeUndefined()
  })
})
