import { describe, expect, it, vi } from 'vitest'

vi.mock('./supabase', () => ({ sb: {} }))

import { documentoConTipo, separarTelefono, tiposDocumento, unirTelefono } from './pais'

describe('separarTelefono', () => {
  it('un número viejo en formato local es del país de la clínica', () => {
    expect(separarTelefono('3168642973', '57')).toEqual({ prefijo: '57', numero: '3168642973' })
  })
  it('un número guardado con indicativo extranjero lo conserva', () => {
    expect(separarTelefono('+1 305 555 1234', '57')).toEqual({ prefijo: '1', numero: '305 555 1234' })
  })
  it('elige el indicativo más largo que coincide (+593, no +59…)', () => {
    expect(separarTelefono('+593 991234567', '57')).toEqual({ prefijo: '593', numero: '991234567' })
  })
  it('vacío', () => {
    expect(separarTelefono(null, '58')).toEqual({ prefijo: '58', numero: '' })
  })
})

describe('unirTelefono', () => {
  it('arma el formato internacional', () => {
    expect(unirTelefono('57', '316 864 2973')).toBe('+57 316 864 2973')
  })
  it('quita el 0 del formato local', () => {
    expect(unirTelefono('58', '0412-1234567')).toBe('+58 412-1234567')
  })
  it('sin número queda vacío', () => {
    expect(unirTelefono('57', '  ')).toBe('')
  })
  it('ida y vuelta', () => {
    const t = unirTelefono('1', '305 555 1234')
    expect(separarTelefono(t, '57')).toEqual({ prefijo: '1', numero: '305 555 1234' })
  })
})

describe('tipos de documento', () => {
  it('Colombia empieza por cédula de ciudadanía', () => {
    expect(tiposDocumento('CO')[0].codigo).toBe('CC')
  })
  it('un tipo de otro país se conserva al editar', () => {
    expect(tiposDocumento('CO', 'V').some((t) => t.codigo === 'V')).toBe(true)
  })
  it('documento con sigla', () => {
    expect(documentoConTipo('1022399551', 'CC')).toBe('CC 1022399551')
    expect(documentoConTipo('1022399551', null)).toBe('1022399551')
  })
})
