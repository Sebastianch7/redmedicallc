import { describe, expect, it } from 'vitest'
import { agruparCargos, cuentaHtml, totalCargos, type CargoCuenta, type DatosHojaCuenta } from './impresion'

const c = (id: string, category: string, amount: number): CargoCuenta => ({ id, category, description: 'Item ' + id, quantity: 1, amount, currency: 'USD', charged_at: '2026-10-01T10:00:00Z' })
const cargos = [c('1', 'laboratorio', 10), c('2', 'medicamento', 5.5), c('3', 'laboratorio', 2)]
const base: DatosHojaCuenta = {
  titulo: 'Cuenta de urgencia',
  organizacion: { name: 'Clínica X' },
  paciente: { name: 'Ana', document: 'V-1', birthdate: null },
  datosIngreso: [['Ingreso a urgencia', '01/10/2026']],
  cargos,
  detallada: false,
  pie: 'Pie',
}

describe('cuentas', () => {
  it('agrupa por categoría con subtotales', () => {
    const g = agruparCargos(cargos)
    expect(g.map((x) => [x.categoria, x.subtotal])).toEqual([
      ['laboratorio', 12],
      ['medicamento', 5.5],
    ])
    expect(totalCargos(cargos)).toBe(17.5)
  })
  it('el resumen tiene un renglón por categoría y el total', () => {
    const h = cuentaHtml(base)
    expect(h).toContain('(resumen)')
    expect(h).toContain('2 ítem(s)')
    expect(h).toContain('USD 17.50')
    expect(h).not.toContain('Item 1')
  })
  it('la detallada lista cada cargo', () => {
    const h = cuentaHtml({ ...base, detallada: true })
    expect(h).toContain('(detalle)')
    expect(h).toContain('Item 1')
    expect(h).toContain('Item 3')
  })
})
