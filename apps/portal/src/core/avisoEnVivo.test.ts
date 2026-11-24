import { describe, expect, it } from 'vitest'
import { avisoMensaje, avisoResultado, recortar } from './avisoEnVivo'

describe('recortar', () => {
  it('deja igual lo corto y junta espacios', () => {
    expect(recortar('  Hola,\n ¿cómo  sigue?  ')).toBe('Hola, ¿cómo sigue?')
  })
  it('corta en palabra entera con …', () => {
    const r = recortar('Los valores de su hemograma están dentro de lo esperado, siga con la medicación igual', 40)
    expect(r.endsWith('…')).toBe(true)
    expect(r.length).toBeLessThanOrEqual(41)
    expect(r).toBe('Los valores de su hemograma están…')
  })
})

describe('avisoMensaje', () => {
  it('nombra al médico y muestra el comienzo', () => {
    expect(avisoMensaje('Dr. Antonio Villalba', 'Ya vi sus exámenes')).toBe('Mensaje nuevo de Dr. Antonio Villalba: “Ya vi sus exámenes”')
  })
  it('sin nombre dice "tu médico"', () => {
    expect(avisoMensaje(null, '')).toBe('Mensaje nuevo de tu médico')
  })
})

describe('avisoResultado', () => {
  it('con y sin nombre del examen', () => {
    expect(avisoResultado('Hemograma')).toBe('Llegó tu resultado: Hemograma')
    expect(avisoResultado(undefined)).toBe('Llegó un resultado nuevo')
  })
})
