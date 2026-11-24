import { describe, expect, it } from 'vitest'
import { calcularAnalitica, calcularEmbudo, type CitaAnalitica } from './analitica'

const rango = { desde: '2026-09-01', hasta: '2026-09-30' }
const cita = (pid: string, status: string, fecha: string, prof = 'pr1'): CitaAnalitica => ({ starts_at: fecha, status, patient_id: pid, professional_id: prof, professionals: { name: 'Dra. ' + prof } })
const periodo = [cita('a', 'atendida', '2026-09-02T12:00:00Z'), cita('a', 'no_asistio', '2026-09-03T12:00:00Z'), cita('b', 'no_asistio', '2026-09-04T12:00:00Z', 'pr2'), cita('c', 'cancelada', '2026-09-05T12:00:00Z')]
const todas = [{ patient_id: 'a', starts_at: '2026-08-10T12:00:00Z' }, ...periodo.map((c) => ({ patient_id: c.patient_id, starts_at: c.starts_at }))]
const pacientes = [
  { id: 'a', sex: 'F', birthdate: '1990-01-01', name: 'Ana' },
  { id: 'b', sex: 'M', birthdate: '2015-01-01', name: 'Beto' },
  { id: 'c', sex: null, birthdate: null, name: 'Caro' },
]

describe('calcularAnalitica()', () => {
  const d = calcularAnalitica(periodo, todas, pacientes, rango, 3)
  it('suspensiones: tasas y rankings', () => {
    expect(d.suspensiones).toMatchObject({ noshow: 2, canceladas: 1, atendidas: 1, total: 4, pctNoShow: 50, pctCancel: 25, pctAtencion: 25 })
    expect(d.suspensiones.noshowPorProfesional).toEqual([
      { label: 'Dra. pr1', value: 1 },
      { label: 'Dra. pr2', value: 1 },
    ])
    expect(d.suspensiones.pacientesConMasNoshow.map((r) => r.label).sort()).toEqual(['Ana', 'Beto'])
  })
  it('pacientes: nuevos = primera cita dentro del periodo', () => {
    expect(d.pacientes).toMatchObject({ registrados: 3, atendidos: 3, nuevos: 2, recurrentes: 1 })
    expect(d.pacientes.porSexo.map((r) => r.label)).toEqual(['Femenino', 'Masculino', 'Otro / NE'])
    expect(d.pacientes.masFrecuentes[0]).toEqual({ label: 'Ana', value: 2 })
  })
  it('crecimiento: citas por mes de toda la historia', () => {
    expect(d.crecer.porMes).toEqual([
      { label: '08/26', value: 1 },
      { label: '09/26', value: 4 },
    ])
    expect(d.crecer.promedioMensual).toBe(3)
  })
  it('sin citas no divide por cero', () => {
    expect(calcularAnalitica([], [], [], rango, 0).suspensiones.pctNoShow).toBe(0)
  })
})

describe('calcularEmbudo()', () => {
  it('cuenta cada etapa y porcentajes sobre el total', () => {
    const e = calcularEmbudo([
      { status: 'atendida', patient_id: 'a' },
      { status: 'confirmada', patient_id: 'b' },
      { status: 'agendada', patient_id: 'a' },
      { status: 'no_asistio', patient_id: null },
    ])
    expect(e.total).toBe(4)
    expect(e.unicos).toBe(2)
    expect(e.embudo.map((x) => x.n)).toEqual([4, 2, 1, 1, 1])
    expect(e.pct(e.atendidas)).toBe(25)
    expect(e.pctConfirmacion).toBe(50)
  })
})
