import { describe, expect, it } from 'vitest'
import { docCol, docLink, encCol, encLink, type Encuentro, type EncuentroDocumento } from './encuentro'

const unaUrgencia: Encuentro = { kind: 'er', id: 'er-1', patientId: 'pac-1' }
const unaHospitalizacion: Encuentro = { kind: 'adm', id: 'adm-1', patientId: 'pac-1' }

describe('encCol()', () => {
  it('una urgencia usa er_visit_id', () => {
    expect(encCol(unaUrgencia)).toBe('er_visit_id')
  })
  it('una hospitalización usa admission_id', () => {
    expect(encCol(unaHospitalizacion)).toBe('admission_id')
  })
})

describe('encLink() — exclusión mutua garantizada', () => {
  it('una urgencia engancha er_visit_id y deja admission_id en null', () => {
    expect(encLink(unaUrgencia)).toEqual({ er_visit_id: 'er-1', admission_id: null })
  })

  it('una hospitalización engancha admission_id y deja er_visit_id en null', () => {
    expect(encLink(unaHospitalizacion)).toEqual({ admission_id: 'adm-1', er_visit_id: null })
  })

  it.each<Encuentro>([unaUrgencia, unaHospitalizacion])('nunca deja las dos columnas seteadas a la vez (%o)', (enc) => {
    const link = encLink(enc)
    const seteadas = [link.admission_id, link.er_visit_id].filter((v) => v !== null)
    expect(seteadas).toHaveLength(1)
  })

  it('la columna que setea encLink() coincide siempre con la que dice encCol()', () => {
    for (const enc of [unaUrgencia, unaHospitalizacion]) {
      const columna = encCol(enc)
      const link = encLink(enc)
      expect(link[columna]).toBe(enc.id)
    }
  })
})

describe('docLink()/docCol() — documentos clínicos (receta, orden de examen)', () => {
  const unaConsulta: EncuentroDocumento = { kind: 'consulta', id: 'cons-1', patientId: 'pac-1' }

  it('una consulta engancha consultation_id y deja las otras dos en null', () => {
    expect(docCol(unaConsulta)).toBe('consultation_id')
    expect(docLink(unaConsulta)).toEqual({ consultation_id: 'cons-1', admission_id: null, er_visit_id: null })
  })

  it('urgencia y hospitalización quedan igual que encLink(), con consultation_id en null', () => {
    expect(docLink(unaUrgencia)).toEqual({ consultation_id: null, er_visit_id: 'er-1', admission_id: null })
    expect(docLink(unaHospitalizacion)).toEqual({ consultation_id: null, admission_id: 'adm-1', er_visit_id: null })
  })

  it.each<EncuentroDocumento>([unaUrgencia, unaHospitalizacion, unaConsulta])('exactamente una columna seteada, la que dice docCol() (%o)', (enc) => {
    const link = docLink(enc)
    expect([link.admission_id, link.er_visit_id, link.consultation_id].filter((v) => v !== null)).toHaveLength(1)
    expect(link[docCol(enc)]).toBe(enc.id)
  })
})
