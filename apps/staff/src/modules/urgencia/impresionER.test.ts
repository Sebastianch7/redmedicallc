import { describe, expect, it } from 'vitest'
import { altaCompletaERHtml, resumenERHtml } from './impresionER'
import type { DatosImpresionER } from './types'

function datosBase(overrides: Partial<DatosImpresionER['visita']> = {}): DatosImpresionER {
  return {
    visita: {
      id: 'v1',
      arrived_at: '2026-09-06T10:00:00.000Z',
      chief_complaint: 'dolor torácico',
      diagnosis: null,
      disposition: null,
      patients: { name: 'Juan Pérez', birthdate: '1990-01-01', document: '12345678' },
      professionals: null,
      ...overrides,
    },
    vitales: [],
    medicamentos: [],
    notas: [],
    recetaItems: [],
  }
}

const org = { name: 'Clínica Demo', address: 'Av. Siempre Viva 123', phone: '0212-1234567', rif: 'J-12345678-9' }

describe('resumenERHtml — igual a printERSummary() (index.html:7040-7074)', () => {
  it('usa el label "Motivo de consulta" (distinto del de altaCompletaERHtml)', () => {
    const html = resumenERHtml(datosBase(), org)
    expect(html).toContain('Motivo de consulta:')
    expect(html).toContain('dolor torácico')
  })

  it('sin profesional, la firma queda vacía (sin fallback a userName, a diferencia de altaCompletaERHtml)', () => {
    const html = resumenERHtml(datosBase(), org)
    expect(html).toContain('<div class="rx-sign-line"></div>')
  })

  it('sin diagnóstico/disposición/medicamentos/receta, no muestra esos bloques', () => {
    const html = resumenERHtml(datosBase(), org)
    expect(html).not.toContain('Diagnóstico')
    expect(html).not.toContain('Destino')
    expect(html).not.toContain('Tratamiento / medicamentos')
    expect(html).not.toContain('Récipe')
  })

  it('escapa el contenido de los datos del paciente', () => {
    const datos = datosBase({ patients: { name: '<script>x</script>', birthdate: null, document: null } })
    const html = resumenERHtml(datos, org)
    expect(html).not.toContain('<script>x</script>')
    expect(html).toContain('&lt;script&gt;')
  })
})

describe('altaCompletaERHtml — igual a printAltaCompletaER() (index.html:7076-7135)', () => {
  it('usa el label "Motivo" (sin "de consulta", a diferencia de resumenERHtml)', () => {
    const html = altaCompletaERHtml(datosBase(), org, 'Dra. Prueba')
    expect(html).toContain('<b>Motivo:</b>')
    expect(html).not.toContain('Motivo de consulta')
  })

  it('sin profesional, la firma cae al nombre del usuario logueado (userName)', () => {
    const html = altaCompletaERHtml(datosBase(), org, 'Dra. Prueba')
    expect(html).toContain('Dra. Prueba')
  })

  it('sin medicamentos ni indicaciones al alta, no arma la hoja 2 (Tratamiento)', () => {
    const html = altaCompletaERHtml(datosBase(), org, '')
    expect(html).not.toContain('Tratamiento e indicaciones')
  })

  it('con indicaciones al alta pero sin medicamentos, sí arma la hoja 2', () => {
    const datos = datosBase()
    datos.notas = [{ id: 'n1', created_at: '2026-09-06T10:00:00.000Z', content: 'Reposo relativo', kind: 'indicaciones_alta', professionals: null }]
    const html = altaCompletaERHtml(datos, org, '')
    expect(html).toContain('Tratamiento e indicaciones')
    expect(html).toContain('Reposo relativo')
    expect(html).toContain('Sin medicamentos indicados durante la atención.')
  })

  it('sin ítems de receta, no arma la hoja 3 (Récipe médico)', () => {
    const html = altaCompletaERHtml(datosBase(), org, '')
    expect(html).not.toContain('Récipe médico')
  })

  it('con ítems de receta, arma la hoja 3 con page-break', () => {
    const datos = datosBase()
    datos.recetaItems = [{ medication: 'Amoxicilina', dose: '500mg', instructions: 'c/8h por 7 días' }]
    const html = altaCompletaERHtml(datos, org, '')
    expect(html).toContain('Récipe médico')
    expect(html).toContain('Amoxicilina')
    expect(html).toContain('page-break-before:always')
  })

  it('con disposition, muestra el destino traducido (no la clave cruda)', () => {
    const datos = datosBase({ disposition: 'domicilio' })
    const html = altaCompletaERHtml(datos, org, '')
    expect(html).toContain('Destino')
    expect(html).not.toContain('>domicilio<')
  })
})
