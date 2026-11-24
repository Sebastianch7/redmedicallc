import { describe, expect, it } from 'vitest'
import { calcularDiario, calcularFinanzas, calcularInicio, clasificarClinicaLista, ctrlDateTime, fmtMoney, numOrNull, parsearPreciosExcel } from './helpers'
import type { CashMovement, PuntoClinicaLista } from './types'

const rango = { desde: '2026-09-01', hasta: '2026-09-02' }
const extra = { patCount: 50, erNow: 2, hospNow: 3, consCount: 7 }

describe('fmtMoney', () => {
  it('formatea con separador es-VE y hasta 2 decimales', () => {
    expect(fmtMoney(1234.5)).toBe('1.234,5')
  })
  it('trata valores no numéricos como 0', () => {
    expect(fmtMoney(Number.NaN)).toBe('0')
  })
})

describe('calcularInicio', () => {
  it('cuenta citas por estado, con médico y hora, y calcula tasas de atención/no-show', () => {
    const apptList = [
      { starts_at: '2026-09-01T09:00:00.000Z', status: 'atendida', patient_id: 'p1', professional_id: 'd1', professionals: { name: 'Dra. Pérez' } },
      { starts_at: '2026-09-01T10:00:00.000Z', status: 'no_asistio', patient_id: 'p2', professional_id: 'd1', professionals: { name: 'Dra. Pérez' } },
      { starts_at: '2026-09-02T11:00:00.000Z', status: 'agendada', patient_id: 'p1', professional_id: null, professionals: null },
    ]
    const r = calcularInicio(apptList, [], [], rango, extra)
    expect(r.kpis.citasPeriodo).toBe(3)
    expect(r.kpis.atendidas).toBe(1)
    expect(r.kpis.noshow).toBe(1)
    expect(r.kpis.pctAtencion).toBe(33)
    expect(r.kpis.pctNoShow).toBe(33)
    expect(r.profRows).toEqual([{ label: 'Dra. Pérez', value: 1 }])
    expect(r.statusRows.find((s) => s.label === 'Ya se atendió')?.value).toBe(1)
  })

  it('marca como nuevo solo al paciente cuya primera cita histórica cae dentro del periodo', () => {
    const apptList = [
      { starts_at: '2026-09-01T09:00:00.000Z', status: 'atendida', patient_id: 'nuevo', professional_id: null, professionals: null },
      { starts_at: '2026-09-01T09:00:00.000Z', status: 'atendida', patient_id: 'viejo', professional_id: null, professionals: null },
    ]
    const allAppts = [
      { patient_id: 'nuevo', starts_at: '2026-09-01T09:00:00.000Z' },
      { patient_id: 'viejo', starts_at: '2026-01-01T09:00:00.000Z' },
    ]
    const r = calcularInicio(apptList, allAppts, [], rango, extra)
    expect(r.kpis.pacientesAtendidos).toBe(2)
    expect(r.kpis.pacNuevos).toBe(1)
    expect(r.kpis.pacRecurrentes).toBe(1)
  })

  it('suma ingresos/egresos usando amount_usd cuando existe, si no amount', () => {
    const cashList: Array<{ kind: 'ingreso' | 'egreso'; amount_usd: number | null; amount: number | null }> = [
      { kind: 'ingreso', amount_usd: 100, amount: 999 },
      { kind: 'ingreso', amount_usd: null, amount: 50 },
      { kind: 'egreso', amount_usd: 30, amount: null },
    ]
    const r = calcularInicio([], [], cashList, rango, extra)
    expect(r.kpis.ingresos).toBe(150)
    expect(r.kpis.egresos).toBe(30)
    expect(r.kpis.ingresosNetos).toBe(120)
  })

  it('arma una fila por cada día del rango, incluso sin citas', () => {
    const r = calcularInicio([], [], [], { desde: '2026-09-01', hasta: '2026-09-03' }, extra)
    expect(r.dayRows).toHaveLength(3)
    expect(r.dayRows.every((d) => d.value === 0)).toBe(true)
  })

  it('arma 14 franjas horarias fijas (7 a 20) aunque no haya citas', () => {
    const r = calcularInicio([], [], [], rango, extra)
    expect(r.hourRows).toHaveLength(14)
    expect(r.hourRows[0].label).toBe('7')
    expect(r.hourRows.at(-1)?.label).toBe('20')
  })
})

describe('parsearPreciosExcel', () => {
  it('reporta error si no se pegó nada', () => {
    expect(parsearPreciosExcel('  ')).toEqual({ filas: [], errores: ['No pegaste nada.'] })
  })

  it('parsea columnas separadas por tabulación: nombre, precio, categoría, código', () => {
    const r = parsearPreciosExcel('Hematología completa\t12\tlaboratorio\tLAB-HEM')
    expect(r.errores).toEqual([])
    expect(r.filas).toEqual([{ name: 'Hematología completa', price: 12, category: 'laboratorio', code: 'LAB-HEM' }])
  })

  it('acepta punto y coma como separador alternativo, código y categoría son opcionales', () => {
    const r = parsearPreciosExcel('Consulta general;25')
    expect(r.filas).toEqual([{ name: 'Consulta general', price: 25, category: 'otro', code: null }])
  })

  it('cae a categoría "otro" si la categoría no existe en PRECIO_CATS', () => {
    const r = parsearPreciosExcel('Item raro\t10\tcategoria-inventada')
    expect(r.filas[0].category).toBe('otro')
  })

  it('acepta coma decimal y símbolos de moneda en el precio', () => {
    const r = parsearPreciosExcel('Ecografía\t$35,50')
    expect(r.filas[0].price).toBe(35.5)
  })

  it('reporta fila sin nombre y fila con precio no numérico, sin agregarlas a filas', () => {
    const r = parsearPreciosExcel('Item A\t10\n\tsolo precio\nSin precio\tabc')
    expect(r.filas).toEqual([{ name: 'Item A', price: 10, category: 'otro', code: null }])
    expect(r.errores).toHaveLength(2)
    expect(r.errores[0]).toMatch(/sin nombre/)
    expect(r.errores[1]).toMatch(/no se entiende/)
  })

  it('ignora líneas en blanco', () => {
    const r = parsearPreciosExcel('Item A\t10\n\n\nItem B\t20')
    expect(r.filas).toHaveLength(2)
  })
})

describe('numOrNull', () => {
  it('devuelve null para vacío/nulo/indefinido', () => {
    expect(numOrNull('')).toBeNull()
    expect(numOrNull('   ')).toBeNull()
    expect(numOrNull(null)).toBeNull()
    expect(numOrNull(undefined)).toBeNull()
  })
  it('acepta coma decimal', () => {
    expect(numOrNull('40,50')).toBe(40.5)
  })
  it('devuelve null si no es numérico', () => {
    expect(numOrNull('abc')).toBeNull()
  })
  it('acepta 0 y negativos (la validación de rango la hace el llamador)', () => {
    expect(numOrNull('0')).toBe(0)
    expect(numOrNull('-5')).toBe(-5)
  })
})

function mov(over: Partial<CashMovement>): CashMovement {
  return { id: '1', kind: 'ingreso', amount: 0, amount_usd: null, currency: 'USD', exchange_rate: null, pay_method: null, concept: null, category: null, moved_at: '2026-09-01', patient_id: null, professional_id: null, ...over }
}

describe('calcularFinanzas', () => {
  it('separa ingresos y egresos, usando amount_usd si existe', () => {
    const r = calcularFinanzas([mov({ kind: 'ingreso', amount: 100, amount_usd: 100, category: 'Consultas' }), mov({ kind: 'egreso', amount: 30, amount_usd: 30, category: 'Insumos' })])
    expect(r.ingresos).toBe(100)
    expect(r.egresos).toBe(30)
    expect(r.neto).toBe(70)
    expect(r.catRows).toEqual([{ label: 'Consultas', value: 100 }])
    expect(r.catEgRows).toEqual([{ label: 'Insumos', value: 30 }])
  })

  it('agrupa sin categoría como "Sin categoría" y ordena de mayor a menor', () => {
    const r = calcularFinanzas([mov({ kind: 'ingreso', amount: 10, amount_usd: 10, category: null }), mov({ kind: 'ingreso', amount: 50, amount_usd: 50, category: 'Exámenes' })])
    expect(r.catRows[0]).toEqual({ label: 'Exámenes', value: 50 })
    expect(r.catRows[1]).toEqual({ label: 'Sin categoría', value: 10 })
  })

  it('devuelve la lista de movimientos tal cual, para renderizar el detalle', () => {
    const lista = [mov({ id: 'a' }), mov({ id: 'b' })]
    expect(calcularFinanzas(lista).movimientos).toBe(lista)
  })
})

describe('calcularDiario', () => {
  it('cuenta citas de hoy por estado y arma los totales de agendadas/confirmadas', () => {
    const r = calcularDiario([
      { starts_at: '2026-09-07T09:00:00Z', status: 'atendida' },
      { starts_at: '2026-09-07T10:00:00Z', status: 'agendada' },
      { starts_at: '2026-09-07T11:00:00Z', status: 'confirmada' },
      { starts_at: '2026-09-07T12:00:00Z', status: 'no_asistio' },
    ])
    expect(r.citasHoy).toBe(4)
    expect(r.atendidasHoy).toBe(1)
    expect(r.agendadasConfirmadas).toBe(2)
    expect(r.noShowHoy).toBe(1)
    expect(r.statusRows.map((s) => s.value).reduce((a, b) => a + b, 0)).toBe(4)
  })

  it('devuelve ceros y filas vacías sin citas', () => {
    const r = calcularDiario([])
    expect(r.citasHoy).toBe(0)
    expect(r.statusRows).toEqual([])
  })
})

describe('ctrlDateTime', () => {
  it('formatea día-mes abreviado y hora:minuto', () => {
    const r = ctrlDateTime('2026-09-07T12:00:00Z')
    expect(r).toMatch(/^\d{2}-\w+\.?\s+\d{1,2}:\d{2}/)
  })
})

function punto(over: Partial<PuntoClinicaLista>): PuntoClinicaLista {
  return { titulo: 'Punto', detalle: 'Detalle', listo: false, critico: false, donde: null, ...over }
}

describe('clasificarClinicaLista', () => {
  it('"Todavía no" si hay al menos un crítico sin resolver, aunque haya menores también', () => {
    const r = clasificarClinicaLista([punto({ listo: false, critico: true }), punto({ listo: false, critico: false })])
    expect(r.semaforo.t).toBe('Todavía no')
    expect(r.faltanCriticos).toHaveLength(1)
    expect(r.faltanMenores).toHaveLength(1)
  })

  it('"Casi" si no hay críticos pendientes pero sí menores', () => {
    const r = clasificarClinicaLista([punto({ listo: true, critico: true }), punto({ listo: false, critico: false })])
    expect(r.semaforo.t).toBe('Casi')
    expect(r.faltanCriticos).toHaveLength(0)
  })

  it('"Listos" si todos los puntos están resueltos', () => {
    const r = clasificarClinicaLista([punto({ listo: true, critico: true }), punto({ listo: true, critico: false })])
    expect(r.semaforo.t).toBe('Listos')
    expect(r.listos).toHaveLength(2)
  })

  it('el mensaje cuenta cuántos puntos faltan', () => {
    const r = clasificarClinicaLista([punto({ listo: false, critico: true }), punto({ listo: false, critico: true })])
    expect(r.semaforo.d).toContain('2 cosa(s)')
  })
})
