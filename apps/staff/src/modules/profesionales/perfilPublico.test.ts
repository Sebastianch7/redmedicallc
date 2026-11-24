import { describe, expect, it } from 'vitest'
import { experienciaIncompleta, limpiarExperiencia, limpiarFormacion, separarIdiomas } from './perfilPublico'

describe('limpiarExperiencia', () => {
  it('saca espacios, descarta vacíos y no manda claves sin valor', () => {
    expect(
      limpiarExperiencia([
        { cargo: ' Médico UCI ', lugar: ' Hospital X ', desde: '2021', hasta: ' ', detalle: '' },
        { cargo: '', lugar: '', tipo: '' },
      ])
    ).toEqual([{ cargo: 'Médico UCI', lugar: 'Hospital X', desde: '2021' }])
  })

  it('exige cargo y lugar, igual que la base', () => {
    expect(limpiarExperiencia([{ cargo: 'Médico', lugar: '' }])).toEqual([])
  })

  it('respeta el orden', () => {
    const r = limpiarExperiencia([
      { cargo: 'B', lugar: 'b' },
      { cargo: 'A', lugar: 'a' },
    ])
    expect(r.map((x) => x.cargo)).toEqual(['B', 'A'])
  })
})

describe('experienciaIncompleta', () => {
  it('cuenta las filas con algo escrito que se perderían', () => {
    expect(
      experienciaIncompleta([
        { cargo: 'Médico', lugar: '' },
        { cargo: '', lugar: '', detalle: '' },
        { cargo: 'Ok', lugar: 'Ok' },
      ])
    ).toBe(1)
  })
})

describe('limpiarFormacion', () => {
  it('descarta estudios sin título', () => {
    expect(
      limpiarFormacion([
        { titulo: ' Médico Cirujano ', institucion: ' U. de Chile ', anio: '2011' },
        { titulo: '', institucion: 'X', anio: '' },
      ])
    ).toEqual([{ titulo: 'Médico Cirujano', institucion: 'U. de Chile', anio: '2011' }])
  })
})

describe('separarIdiomas', () => {
  it('separa por coma y limpia', () => {
    expect(separarIdiomas('Español, Inglés ,, ')).toEqual(['Español', 'Inglés'])
  })
})
