import { describe, expect, it } from 'vitest'
import { certificadoHtml, consentimientoHtml, cuerpoCertificado, firmaSub, recipeHtml, textoPlano, type DatosCertificado, type MembreteDoc, type PacienteDoc } from './impresion'

const pac: PacienteDoc = { name: 'Ana <Pérez>', document: 'V-123', birthdate: null, address: 'Calle 1' }
const m: MembreteDoc = { organizacion: { name: 'Clínica X', address: 'Av. 2', phone: '555', rif: 'J-1' }, userName: 'Dr. Juan', userSpecialty: 'Pediatría', userLicense: '999' }
const base: DatosCertificado = { tipo: 'reposo', fecha: '2026-10-05', dias: '3', dx: 'Faringitis', obs: '', textoLibre: '' }

describe('certificado', () => {
  it('reposo incluye días, diagnóstico y domicilio, y escapa HTML', () => {
    const c = cuerpoCertificado(pac, base)
    expect(c).toContain('reposo médico por 3 día(s)')
    expect(c).toContain('por presentar: Faringitis')
    expect(c).toContain('domiciliado(a) en Calle 1')
    expect(c).toContain('Ana &lt;Pérez&gt;')
    expect(c).not.toContain('<Pérez>')
  })
  it('asistencia y salud usan su propia frase', () => {
    expect(cuerpoCertificado(pac, { ...base, tipo: 'asistencia' })).toContain('asistió a consulta médica')
    expect(cuerpoCertificado(pac, { ...base, tipo: 'salud' })).toContain('buen estado de salud general')
  })
  it('texto libre usa solo lo escrito', () => {
    expect(cuerpoCertificado(pac, { ...base, tipo: 'libre', textoLibre: ' Hola ' })).toBe('Hola')
  })
  it('el texto que se guarda no tiene etiquetas', () => {
    expect(textoPlano(cuerpoCertificado(pac, base))).not.toMatch(/<\/?b>/)
  })
  it('la hoja muestra el folio solo si lo hay', () => {
    expect(certificadoHtml(pac, m, base, 'C-0001')).toContain('Folio C-0001')
    expect(certificadoHtml(pac, m, base, null)).not.toContain('Folio')
  })
})

describe('membrete y firma', () => {
  it('firma con especialidad y registro', () => expect(firmaSub(m)).toBe('Pediatría · Reg. 999'))
  it('récipe lista los medicamentos con su dosis', () => {
    const h = recipeHtml(pac, m, [{ name: 'Amoxicilina', dose: '500 mg c/8h' }], 'Reposo')
    expect(h).toContain('Amoxicilina')
    expect(h).toContain('500 mg c/8h')
    expect(h).toContain('<b>Indicaciones:</b> Reposo')
    expect(h).toContain('RIF: J-1')
  })
  it('consentimiento muestra el procedimiento y las dos firmas', () => {
    const h = consentimientoHtml(pac, m, 'Endoscopia', 'Texto')
    expect(h).toContain('<b>Procedimiento:</b> Endoscopia')
    expect(h).toContain('Firma del paciente / representante')
    expect(h).toContain('Médico tratante')
  })
})
