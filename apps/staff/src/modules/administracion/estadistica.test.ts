import { describe, expect, it } from 'vitest'
import { csvAtenciones, csvDiagnosticos, mesAnterior, rangoDeMes } from './estadistica'
import type { ReporteEstadistico } from './types'

const rep: ReporteEstadistico = {
  periodo: { desde: '2026-09-01', hasta: '2026-09-30', zona_horaria: 'America/Santiago' },
  clinica: 'Centro; Médico "Demo"',
  generado_at: '2026-10-09T10:00:00Z',
  resumen: { atenciones: 3, pacientes: 2, por_origen: { consulta: 3 }, con_diagnostico_codificado: 2, por_sexo: { F: 2, M: 1 } },
  tramos: ['00-04', '80+', 'Sin dato'],
  por_diagnostico: [
    { codigo: 'J18.9', descripcion: 'Neumonía, no especificada', sistema: 'CIE-10', total: 2, como_principal: 2, hombres: 1, mujeres: 1, sexo_sin_dato: 0, por_tramo: { '80+': 2 } },
  ],
  por_capitulo: [{ capitulo: 'Cap.10', total: 2 }],
  por_tramo_sexo: [{ tramo: '80+', hombres: 1, mujeres: 2, sin_dato: 0, total: 3 }],
  por_prevision: [{ prevision: 'FONASA', atenciones: 3, pacientes: 2 }],
  por_profesional: [{ profesional: 'Dra. Pérez', atenciones: 3, codificadas: 2 }],
}

describe('mesAnterior() / rangoDeMes()', () => {
  it('el mes anterior completo, también en enero', () => {
    expect(mesAnterior(new Date(2026, 9, 9))).toEqual({ desde: '2026-09-01', hasta: '2026-09-30' })
    expect(mesAnterior(new Date(2026, 0, 15))).toEqual({ desde: '2025-12-01', hasta: '2025-12-31' })
  })
  it('febrero bisiesto', () => {
    expect(rangoDeMes('2028-02')).toEqual({ desde: '2028-02-01', hasta: '2028-02-29' })
  })
})

describe('csvDiagnosticos()', () => {
  const csv = csvDiagnosticos(rep)
  it('empieza con BOM y usa ; con comillas cuando hace falta', () => {
    expect(csv.startsWith('﻿')).toBe(true)
    expect(csv).toContain('Clínica;"Centro; Médico ""Demo"""')
  })
  it('una columna por tramo, con 0 donde no hubo atenciones', () => {
    expect(csv).toContain('Sistema;Código;Diagnóstico;Total;Como principal;Hombres;Mujeres;Sexo sin dato;00-04;80+;Sin dato')
    expect(csv).toContain('CIE-10;J18.9;Neumonía, no especificada;2;2;1;1;0;0;2;0')
  })
})

describe('csvAtenciones()', () => {
  it('trae tramo, previsión y profesional', () => {
    const csv = csvAtenciones(rep)
    expect(csv).toContain('80+;1;2;0;3')
    expect(csv).toContain('FONASA;3;2')
    expect(csv).toContain('Dra. Pérez;3;2')
  })
})
