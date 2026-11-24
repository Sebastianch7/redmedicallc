import { describe, expect, it } from 'vitest'
import { resumenBalanceHidrico } from './helpers'
import type { FluidBalanceEntry } from './types'

function registro(kind: 'ingreso' | 'egreso', amount_ml: number): FluidBalanceEntry {
  return { id: kind + amount_ml, kind, concept: null, amount_ml, measured_at: '2026-09-07T00:00:00.000Z' }
}

describe('resumenBalanceHidrico — igual al cálculo de ing/egr/bal de loadFluid() (index.html:8652-8654)', () => {
  it('sin registros, todo en cero', () => {
    expect(resumenBalanceHidrico([])).toEqual({ ingreso: 0, egreso: 0, balance: 0 })
  })

  it('suma ingresos y egresos por separado y resta para el balance', () => {
    const registros = [registro('ingreso', 500), registro('ingreso', 300), registro('egreso', 200)]
    expect(resumenBalanceHidrico(registros)).toEqual({ ingreso: 800, egreso: 200, balance: 600 })
  })

  it('balance negativo cuando los egresos superan a los ingresos', () => {
    const registros = [registro('ingreso', 100), registro('egreso', 400)]
    expect(resumenBalanceHidrico(registros).balance).toBe(-300)
  })
})
