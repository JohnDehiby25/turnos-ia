import { describe, expect, it } from 'vitest'
import { isoPlusDays } from './bogota'

describe('bogota', () => {
  it('isoPlusDays_sumaDias_aUnaFechaIso', () => {
    expect(isoPlusDays('2026-12-07', 1)).toBe('2026-12-08')
    expect(isoPlusDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(isoPlusDays('2026-12-07', 14)).toBe('2026-12-21')
  })

  it('isoPlusDays_restaDias_conOffsetNegativo', () => {
    expect(isoPlusDays('2026-12-01', -1)).toBe('2026-11-30')
  })
})
