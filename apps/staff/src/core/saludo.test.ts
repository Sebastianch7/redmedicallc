import { describe, expect, it } from 'vitest'
import { nombreSaludo } from './saludo'

describe('nombreSaludo()', () => {
  it('con título conserva título y primer nombre', () => {
    expect(nombreSaludo('Dra. Marisol Contreras')).toBe('Dra. Marisol')
    expect(nombreSaludo('Dr Antonio Villalba')).toBe('Dr Antonio')
  })
  it('sin título, el primer nombre', () => {
    expect(nombreSaludo('  Luis   Pérez ')).toBe('Luis')
  })
  it('vacío', () => {
    expect(nombreSaludo('')).toBe('bienvenido')
    expect(nombreSaludo(null)).toBe('bienvenido')
  })
})
