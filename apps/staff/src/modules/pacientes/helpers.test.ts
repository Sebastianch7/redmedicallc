import { describe, expect, it } from 'vitest'
import { calcularIMC, inicialesPaciente, pasosCita } from './helpers'

describe('calcularIMC', () => {
  it('devuelve null sin peso o sin talla', () => {
    expect(calcularIMC(null, 170)).toBeNull()
    expect(calcularIMC(70, null)).toBeNull()
    expect(calcularIMC(0, 170)).toBeNull()
  })

  it('devuelve null fuera de los rangos válidos (talla 50-260, peso 1-400)', () => {
    expect(calcularIMC(70, 49)).toBeNull()
    expect(calcularIMC(70, 261)).toBeNull()
    expect(calcularIMC(401, 170)).toBeNull()
  })

  it('clasifica bajo peso (< 18.5)', () => {
    const r = calcularIMC(50, 180)
    expect(r?.categoria).toBe('bajo')
    expect(r?.texto).toBe('bajo peso')
  })

  it('clasifica normal (18.5 a <25)', () => {
    const r = calcularIMC(70, 175)
    expect(r?.categoria).toBe('ok')
    expect(r?.texto).toBe('normal')
  })

  it('clasifica sobrepeso (25 a <30)', () => {
    const r = calcularIMC(85, 175)
    expect(r?.categoria).toBe('sobre')
  })

  it('clasifica obesidad I/II/III según el rango', () => {
    expect(calcularIMC(95, 170)?.texto).toBe('obesidad I')
    expect(calcularIMC(105, 170)?.texto).toBe('obesidad II')
    expect(calcularIMC(120, 170)?.texto).toBe('obesidad III')
  })

  it('redondea el valor a 1 decimal', () => {
    const r = calcularIMC(70, 175)
    expect(r?.valor).toBe(Math.round((70 / (1.75 * 1.75)) * 10) / 10)
  })
})

describe('inicialesPaciente', () => {
  it('toma la primera letra de nombre y apellido', () => {
    expect(inicialesPaciente('Juan Pérez')).toBe('JP')
  })
  it('usa "?" si no hay nombre', () => {
    expect(inicialesPaciente(null)).toBe('?')
    expect(inicialesPaciente('')).toBe('?')
  })
  it('ignora nombres compuestos de más de 2 palabras (solo toma las 2 primeras)', () => {
    expect(inicialesPaciente('Ana María Gómez López')).toBe('AM')
  })
})

describe('pasosCita', () => {
  const base = { created_at: '2026-10-07T00:44:00Z', arrived_at: null, attended_at: null, closed_at: null, cancelled_at: null, cancel_reason: null }
  it('una cita recién agendada tiene un solo paso', () => {
    expect(pasosCita(base).map((p) => p.texto)).toEqual(['Se agendó'])
  })
  it('una cita atendida muestra todo el recorrido en orden', () => {
    const c = { ...base, arrived_at: '2026-10-07T00:51:27Z', attended_at: '2026-10-07T00:51:31Z', closed_at: '2026-10-07T00:51:40Z' }
    expect(pasosCita(c).map((p) => p.texto)).toEqual(['Se agendó', 'Llegó', 'Entró a la consulta', 'Se atendió'])
  })
  it('una cita anulada muestra el motivo', () => {
    expect(pasosCita({ ...base, cancelled_at: '2026-10-07T01:00:00Z', cancel_reason: 'viaje' })[1].texto).toBe('Se anuló (viaje)')
  })
})
