import { describe, expect, it } from 'vitest'
import { etiquetaTarifa, montoTarifa } from './tarifa'

const nombre = (c: string) => ({ fonasa: 'FONASA', isapre_colmena: 'Isapre Colmena' })[c] || c

describe('montoTarifa', () => {
  it('pesos sin decimales, dólares con decimales solo si hacen falta', () => {
    expect(montoTarifa({ precio: 25000, moneda: 'CLP' })).toBe('CLP 25.000')
    expect(montoTarifa({ precio: 9990, moneda: 'CLP' })).toBe('CLP 9.990')
    expect(montoTarifa({ precio: '18.00', moneda: 'USD' })).toBe('USD 18')
    expect(montoTarifa({ precio: 18.5, moneda: 'USD' })).toBe('USD 18,50')
    expect(montoTarifa({ precio: null, moneda: 'USD' })).toBeNull()
  })
})

describe('etiquetaTarifa', () => {
  it('dice si es por convenio o particular', () => {
    expect(etiquetaTarifa({ prevision: 'particular', precio: 30, moneda: 'USD', convenio: false }, nombre)).toBe('Particular')
    expect(etiquetaTarifa({ prevision: 'fonasa', precio: 12000, moneda: 'CLP', convenio: true }, nombre)).toBe('Convenio FONASA')
    expect(etiquetaTarifa({ prevision: 'fonasa', precio: 30, moneda: 'CLP', convenio: true, sin_tarifa: true }, nombre)).toBe('Convenio FONASA · precio particular')
    expect(etiquetaTarifa({ prevision: 'isapre_colmena', precio: 30, moneda: 'CLP', convenio: false }, nombre)).toBe('Sin convenio con Isapre Colmena · particular')
  })
})
