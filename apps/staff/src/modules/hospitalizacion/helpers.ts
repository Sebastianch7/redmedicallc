import type { FluidBalanceEntry } from './types'

/** Igual al cálculo de `ing`/`egr`/`bal` de `loadFluid()` (index.html:8652-8654). */
export function resumenBalanceHidrico(registros: FluidBalanceEntry[]): { ingreso: number; egreso: number; balance: number } {
  let ingreso = 0
  let egreso = 0
  for (const r of registros) {
    const monto = Number(r.amount_ml) || 0
    if (r.kind === 'ingreso') ingreso += monto
    else egreso += monto
  }
  return { ingreso, egreso, balance: ingreso - egreso }
}
