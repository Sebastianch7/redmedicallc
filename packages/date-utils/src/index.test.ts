import { describe, expect, it, vi } from 'vitest'
import { ageFromBirthdate, cuandoRelativo, fecha, fmtDate } from './index'

describe('fecha/fmtDate — fecha "yyyy-mm-dd" no retrocede un día en huso negativo', () => {
  it('fecha() muestra el mismo día calendario que el string, no uno antes', () => {
    expect(fecha('2026-01-15')).toBe('15-01-2026')
  })
  it('fmtDate() ídem', () => {
    expect(fmtDate('2026-01-15')).toBe('15/01/2026')
  })
  it('fecha() devuelve — para vacío o inválido', () => {
    expect(fecha(null)).toBe('—')
    expect(fecha('no-es-fecha')).toBe('—')
  })
})

describe('ageFromBirthdate — igual a index.html:4445-4452', () => {
  it('resta uno si todavía no llegó el cumpleaños este año', () => {
    vi.setSystemTime(new Date(2026, 5, 1)) // 1 de junio de 2026
    expect(ageFromBirthdate('2000-06-15')).toBe(25)
    vi.useRealTimers()
  })
  it('ya suma el año si el cumpleaños ya pasó', () => {
    vi.setSystemTime(new Date(2026, 5, 20)) // 20 de junio de 2026
    expect(ageFromBirthdate('2000-06-15')).toBe(26)
    vi.useRealTimers()
  })
  it('null si no hay fecha', () => {
    expect(ageFromBirthdate(null)).toBeNull()
  })
})

describe('cuandoRelativo — igual a portal.html:665-672', () => {
  it('hoy/mañana/en N días/fecha en adelante', () => {
    const base = new Date(2026, 5, 10, 12, 0, 0)
    vi.setSystemTime(base)
    expect(cuandoRelativo(new Date(2026, 5, 10))).toBe('hoy')
    expect(cuandoRelativo(new Date(2026, 5, 11))).toBe('mañana')
    expect(cuandoRelativo(new Date(2026, 5, 13))).toBe('en 3 días')
    expect(cuandoRelativo(new Date(2026, 5, 20))).toBe(fecha(new Date(2026, 5, 20)))
    vi.useRealTimers()
  })
})
