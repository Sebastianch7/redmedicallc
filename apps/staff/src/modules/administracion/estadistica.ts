import type { ReporteEstadistico } from './types'

/**
 * Estadístico mensual — armado puro de lo que no calcula la base: el período
 * por defecto (el mes anterior completo) y la planilla CSV para entregar o
 * cargar en otro sistema (separador ";" y BOM, para que Excel en español la
 * abra con tildes y columnas bien).
 */

/** Primer y último día del mes anterior a `hoy`, como AAAA-MM-DD. */
export function mesAnterior(hoy: Date): { desde: string; hasta: string } {
  const primero = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1)
  const ultimo = new Date(hoy.getFullYear(), hoy.getMonth(), 0)
  return { desde: fechaIso(primero), hasta: fechaIso(ultimo) }
}

/** Primer y último día del mes `AAAA-MM`. */
export function rangoDeMes(mes: string): { desde: string; hasta: string } {
  const [a, m] = mes.split('-').map(Number)
  return { desde: fechaIso(new Date(a, m - 1, 1)), hasta: fechaIso(new Date(a, m, 0)) }
}

function fechaIso(d: Date): string {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

function celda(v: unknown): string {
  const s = String(v ?? '')
  return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}

function fila(valores: unknown[]): string {
  return valores.map(celda).join(';')
}

/** Planilla de diagnósticos: una fila por código, con sexo y tramo de edad (quinquenios, como los REM). */
export function csvDiagnosticos(r: ReporteEstadistico): string {
  const lineas = [
    fila(['Clínica', r.clinica]),
    fila(['Período', r.periodo.desde + ' a ' + r.periodo.hasta]),
    fila(['Atenciones', r.resumen.atenciones, 'Pacientes', r.resumen.pacientes, 'Con diagnóstico codificado', r.resumen.con_diagnostico_codificado]),
    '',
    fila(['Sistema', 'Código', 'Diagnóstico', 'Total', 'Como principal', 'Hombres', 'Mujeres', 'Sexo sin dato', ...r.tramos]),
    ...r.por_diagnostico.map((d) =>
      fila([d.sistema, d.codigo, d.descripcion, d.total, d.como_principal, d.hombres, d.mujeres, d.sexo_sin_dato, ...r.tramos.map((t) => d.por_tramo?.[t] ?? 0)]),
    ),
  ]
  return '﻿' + lineas.join('\r\n') + '\r\n'
}

/** Planilla de atenciones por tramo de edad y sexo, previsión y profesional. */
export function csvAtenciones(r: ReporteEstadistico): string {
  const lineas = [
    fila(['Clínica', r.clinica]),
    fila(['Período', r.periodo.desde + ' a ' + r.periodo.hasta]),
    '',
    fila(['Tramo de edad', 'Hombres', 'Mujeres', 'Sexo sin dato', 'Total']),
    ...r.por_tramo_sexo.map((t) => fila([t.tramo, t.hombres, t.mujeres, t.sin_dato, t.total])),
    '',
    fila(['Previsión', 'Atenciones', 'Pacientes']),
    ...r.por_prevision.map((p) => fila([p.prevision, p.atenciones, p.pacientes])),
    '',
    fila(['Profesional', 'Atenciones', 'Con diagnóstico codificado']),
    ...r.por_profesional.map((p) => fila([p.profesional, p.atenciones, p.codificadas])),
  ]
  return '﻿' + lineas.join('\r\n') + '\r\n'
}
