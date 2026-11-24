import { describe, expect, it } from 'vitest'
import { cambiosParaGuardar, filasDesde, precioValido, type Prevision } from './convenios'

const PREV: Prevision[] = [
  { codigo: 'particular', nombre: 'Particular', tipo: 'particular', country_code: null },
  { codigo: 'fonasa', nombre: 'FONASA', tipo: 'publica', country_code: 'CL' },
  { codigo: 'isapre_colmena', nombre: 'Isapre Colmena', tipo: 'privada', country_code: 'CL' },
]

describe('precioValido', () => {
  it('acepta coma decimal, vacío = sin tarifa, rechaza texto y negativos', () => {
    expect(precioValido('12,5')).toBe(12.5)
    expect(precioValido('  ')).toBeNull()
    expect(precioValido('abc')).toBeNaN()
    expect(precioValido('-3')).toBeNaN()
  })
})

describe('filasDesde', () => {
  it('no muestra Particular y arma convenio y tarifas', () => {
    const f = filasDesde(PREV, [{ prevision: 'fonasa', activo: true }], [
      { id: 't1', prevision: 'fonasa', professional_id: null, precio: 12000, moneda: 'CLP' },
      { id: 't2', prevision: 'fonasa', professional_id: 'p1', precio: 15000, moneda: 'CLP' },
    ])
    expect(f.map((x) => x.prevision)).toEqual(['fonasa', 'isapre_colmena'])
    expect(f[0]).toEqual({ prevision: 'fonasa', convenio: true, tarifa: '12000', porProfesional: { p1: '15000' } })
    expect(f[1].convenio).toBe(false)
  })
})

describe('cambiosParaGuardar', () => {
  const tarifas = [{ id: 't1', prevision: 'fonasa', professional_id: null, precio: 12000, moneda: 'CLP' }]
  it('sin cambios no escribe nada', () => {
    const filas = filasDesde(PREV, [{ prevision: 'fonasa', activo: true }], tarifas)
    const c = cambiosParaGuardar(filas, [{ prevision: 'fonasa', activo: true }], tarifas, 'CLP')
    expect(c).toEqual({ convenios: [], insertar: [], actualizar: [], borrar: [], errores: [] })
  })
  it('alta de convenio y tarifa, cambio de precio, borrado al vaciar', () => {
    const filas = filasDesde(PREV, [{ prevision: 'fonasa', activo: true }], tarifas)
    filas[0].tarifa = '13.000'.replace('.', '')
    filas[0].porProfesional = { p9: '' }
    filas[1].convenio = true
    filas[1].tarifa = '20000'
    const c = cambiosParaGuardar(filas, [{ prevision: 'fonasa', activo: true }], tarifas, 'CLP')
    expect(c.convenios).toEqual([{ prevision: 'isapre_colmena', activo: true }])
    expect(c.actualizar).toEqual([{ id: 't1', precio: 13000, moneda: 'CLP' }])
    expect(c.insertar).toEqual([{ prevision: 'isapre_colmena', professional_id: null, precio: 20000, moneda: 'CLP' }])
    const vaciado = filasDesde(PREV, [], tarifas)
    vaciado[0].tarifa = ''
    expect(cambiosParaGuardar(vaciado, [], tarifas, 'CLP').borrar).toEqual(['t1'])
  })
  it('un monto inválido se informa y no se guarda', () => {
    const filas = filasDesde(PREV, [], [])
    filas[0].tarifa = 'doce mil'
    const c = cambiosParaGuardar(filas, [], [], 'CLP', (x) => (x === 'fonasa' ? 'FONASA' : x))
    expect(c.errores[0]).toMatch(/FONASA/)
    expect(c.insertar).toEqual([])
  })
})
