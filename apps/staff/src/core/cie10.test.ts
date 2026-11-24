import { describe, expect, it } from 'vitest'
import { CIE10, agregarCie10, agregarSnomed, buscarCie10, sctValido } from './cie10'

describe('buscarCie10()', () => {
  it('sin texto devuelve los primeros 80 del catálogo', () => {
    expect(buscarCie10('')).toEqual(CIE10.slice(0, 80))
  })
  it('busca por código', () => {
    expect(buscarCie10('i10').map((d) => d.c)).toEqual(['I10'])
  })
  it('busca por diagnóstico, sin importar tildes', () => {
    expect(buscarCie10('neumonia').map((d) => d.c)).toContain('J18')
    expect(buscarCie10('NEUMONÍA').map((d) => d.c)).toContain('J18')
  })
  it('sin resultados devuelve vacío', () => {
    expect(buscarCie10('zzz-no-existe')).toEqual([])
  })
})

describe('agregarCie10()', () => {
  const d = { c: 'I10', n: 'Hipertensión esencial (primaria)' }
  it('con el campo vacío escribe solo el diagnóstico', () => {
    expect(agregarCie10('', d)).toBe('I10 - Hipertensión esencial (primaria)')
    expect(agregarCie10(null, d)).toBe('I10 - Hipertensión esencial (primaria)')
  })
  it('con texto previo lo agrega en una línea nueva', () => {
    expect(agregarCie10('Cefalea tensional  ', d)).toBe('Cefalea tensional\nI10 - Hipertensión esencial (primaria)')
  })
})

describe('sctValido()', () => {
  it('acepta identificadores SNOMED CT reales', () => {
    expect(sctValido('22298006')).toBe(true) // infarto de miocardio
    expect(sctValido('38341003')).toBe(true) // hipertensión
    expect(sctValido('73211009')).toBe(true) // diabetes mellitus
  })
  it('rechaza dígito verificador malo, letras y largos fuera de rango', () => {
    expect(sctValido('22298007')).toBe(false)
    expect(sctValido('2229800A')).toBe(false)
    expect(sctValido('12345')).toBe(false)
    expect(sctValido('022298006')).toBe(false)
  })
})

describe('agregarSnomed()', () => {
  it('agrega la línea "SCT id - término"', () => {
    expect(agregarSnomed('', '22298006', ' Infarto ')).toBe('SCT 22298006 - Infarto')
    expect(agregarSnomed('I10 - HTA', '22298006', '')).toBe('I10 - HTA\nSCT 22298006')
  })
})
