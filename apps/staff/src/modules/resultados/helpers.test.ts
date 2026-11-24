import { describe, expect, it } from 'vitest'
import { MAX_FILAS_CARGA, categoriaDesdeTexto, digitosDocumento, fechaDesdeTexto, parsearResultadosExcel, variantesDocumento } from './helpers'

const HOY = '2026-10-03'

describe('categoriaDesdeTexto()', () => {
  it('vacío es laboratorio', () => expect(categoriaDesdeTexto('')).toBe('laboratorio'))
  it('acepta la clave o el nombre visible, con o sin tildes', () => {
    expect(categoriaDesdeTexto('imagenologia')).toBe('imagenologia')
    expect(categoriaDesdeTexto('Imagenología')).toBe('imagenologia')
    expect(categoriaDesdeTexto('Anatomía patológica')).toBe('anatomia_patologica')
  })
  it('una categoría inventada es null', () => expect(categoriaDesdeTexto('astrología')).toBeNull())
})

describe('fechaDesdeTexto()', () => {
  it('vacío es hoy', () => expect(fechaDesdeTexto('', HOY)).toBe(HOY))
  it('acepta ISO y DD/MM/AAAA', () => {
    expect(fechaDesdeTexto('2026-09-30', HOY)).toBe('2026-09-30')
    expect(fechaDesdeTexto('1/9/2026', HOY)).toBe('2026-09-01')
    expect(fechaDesdeTexto('01-09-2026', HOY)).toBe('2026-09-01')
  })
  it('una fecha que no existe es null', () => {
    expect(fechaDesdeTexto('31/02/2026', HOY)).toBeNull()
    expect(fechaDesdeTexto('ayer', HOY)).toBeNull()
  })
})

describe('cédulas', () => {
  it('solo dígitos', () => expect(digitosDocumento('V-12.345.678')).toBe('12345678'))
  it('variantes incluye las formas guardadas hoy', () => {
    const v = variantesDocumento('12345678')
    expect(v).toContain('12345678')
    expect(v).toContain('V-12345678')
  })
})

describe('parsearResultadosExcel()', () => {
  it('nada pegado', () => expect(parsearResultadosExcel('  ', HOY).errores).toEqual(['No pegaste nada.']))

  it('fila completa separada por tabulaciones', () => {
    const r = parsearResultadosExcel('V-30001117\tHemograma\tLaboratorio\t30/09/2026\tHb 13; Hto 40\thttps://x.test/a.pdf', HOY)
    expect(r.errores).toEqual([])
    expect(r.filas).toEqual([
      { fila: 1, documento: 'V-30001117', name: 'Hemograma', category: 'laboratorio', performedAt: '2026-09-30', report: 'Hb 13; Hto 40', fileUrl: 'https://x.test/a.pdf', valores: [] },
    ])
  })

  it('solo cédula y examen, con punto y coma', () => {
    const r = parsearResultadosExcel('30001117;Glicemia', HOY)
    expect(r.filas[0]).toMatchObject({ category: 'laboratorio', performedAt: HOY, report: '', fileUrl: '' })
  })

  it('separa filas válidas de filas con problema', () => {
    const r = parsearResultadosExcel(['30001117\tHemograma', '\tSin cédula', '30001117\t', '30001117\tRX\tastrología', '30001117\tRX\t\t31/02/2026', '30001117\tRX\t\t\t\tftp://x'].join('\n'), HOY)
    expect(r.filas).toHaveLength(1)
    expect(r.errores).toHaveLength(5)
    expect(r.errores[0]).toMatch(/^Fila 2:/)
  })

  it('junta en un resultado las filas con la misma cédula, examen y fecha, una por valor', () => {
    const r = parsearResultadosExcel(
      [
        '30001117\tHemograma\t\t30/09/2026\t\t\tHemoglobina\t13,1\tg/dL',
        'V-30.001.117\themograma\t\t2026-09-30\tSin observaciones\t\tPlaquetas\t250\tx10³/µL',
        '30001117\tGlucosa\t\t30/09/2026\t\t\tGlucosa\t95',
        '30001117\tPerfil\t\t\t\t\tColesterol total',
      ].join('\n'),
      HOY,
    )
    expect(r.filas).toHaveLength(2)
    expect(r.filas[0]).toMatchObject({ name: 'Hemograma', report: 'Sin observaciones' })
    expect(r.filas[0].valores).toEqual([
      { analito: 'Hemoglobina', valor: '13,1', unidad: 'g/dL' },
      { analito: 'Plaquetas', valor: '250', unidad: 'x10³/µL' },
    ])
    expect(r.filas[1].valores).toEqual([{ analito: 'Glucosa', valor: '95', unidad: '' }])
    expect(r.errores).toEqual(['Fila 4 (30001117): falta el valor de "Colesterol total".'])
  })

  it(`más de ${MAX_FILAS_CARGA} filas se rechaza entero`, () => {
    const texto = Array.from({ length: MAX_FILAS_CARGA + 1 }, () => '30001117\tHemograma').join('\n')
    const r = parsearResultadosExcel(texto, HOY)
    expect(r.filas).toEqual([])
    expect(r.errores[0]).toMatch(/máximo/)
  })
})
