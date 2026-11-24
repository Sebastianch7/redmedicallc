import { describe, expect, it } from 'vitest'
import { vigencia } from './membresia'

const hoy = new Date(2026, 9, 20)

describe('vigencia', () => {
  it('sin plan', () => {
    expect(vigencia([], hoy)).toEqual({ activa: false, hasta: null, quedan: null, renovar: false, vencio: null })
    expect(vigencia([{ plan: 'plus', desde: '2026-08-01', hasta: '2026-08-30' }], hoy).activa).toBe(false)
  })
  it('vencida: dice cuándo venció (el último período)', () => {
    const r = vigencia([
      { plan: 'plus', desde: '2026-07-01', hasta: '2026-07-30' },
      { plan: 'plus', desde: '2026-08-01', hasta: '2026-08-30' },
    ], hoy)
    expect(r.activa).toBe(false)
    expect(r.vencio).toBe('2026-08-30')
  })
  it('vigente, con los días que quedan', () => {
    expect(vigencia([{ plan: 'plus', desde: '2026-10-01', hasta: '2026-10-30' }], hoy)).toEqual({ activa: true, hasta: '2026-10-30', quedan: 10, renovar: false, vencio: null })
  })
  it('sugiere renovar en los últimos 7 días (el mismo aviso que manda la base)', () => {
    expect(vigencia([{ plan: 'plus', desde: '2026-09-28', hasta: '2026-10-27' }], hoy).renovar).toBe(true)
    expect(vigencia([{ plan: 'plus', desde: '2026-09-29', hasta: '2026-10-28' }], hoy).renovar).toBe(false)
  })
  it('si ya renovó, vale el último vencimiento', () => {
    const r = vigencia([
      { plan: 'plus', desde: '2026-09-25', hasta: '2026-10-24' },
      { plan: 'plus', desde: '2026-10-25', hasta: '2026-11-23' },
    ], hoy)
    expect(r.hasta).toBe('2026-11-23')
    expect(r.renovar).toBe(false)
  })
})
