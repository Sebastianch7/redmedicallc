import type { ErVisit, NursingScale, ResultadoRxValidar, RxValidarResponse, TipoEscala, VitalSign } from './types'

/** Igual a `fmtDur()` de index.html:6478. */
export function fmtDur(mins: number): string {
  if (mins < 60) return mins + ' min'
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h + 'h' + (m ? ' ' + m + 'm' : '')
}

/** Igual al cálculo de `waitCell()` (index.html:6483-6489), sin el HTML. */
export function minutosEspera(v: ErVisit, ahora: Date): number {
  const start = new Date(v.arrived_at)
  const end = v.status === 'finalizado' && v.finished_at ? new Date(v.finished_at) : ahora
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000))
}

/** Igual al `cls` de `waitCell()`. */
export function claseEspera(mins: number): 'crit' | 'warn' | '' {
  if (mins >= 60) return 'crit'
  if (mins >= 30) return 'warn'
  return ''
}

export interface SparkSerie {
  label: string
  color: string
  unit: string
  d: string
  ultimo: number
  min: number
  max: number
}

/** Igual a `vsSpark()` de index.html:7138-7148: la ruta SVG de una serie, o `null` si no hay al menos 2 tomas con valor. */
function spark(valores: Array<number | null>, color: string, label: string, unit: string): SparkSerie | null {
  const vals = valores.filter((v): v is number => v != null && !isNaN(v))
  if (vals.length < 2) return null
  const w = 260
  const h = 52
  const pad = 6
  const min = Math.min(...vals)
  const max = Math.max(...vals)
  const range = max - min || 1
  const n = valores.length
  const xs = (i: number) => pad + (i * (w - 2 * pad)) / (n - 1 || 1)
  const ys = (v: number) => h - pad - ((v - min) / range) * (h - 2 * pad)
  let d = ''
  let started = false
  valores.forEach((v, i) => {
    if (v == null || isNaN(v)) return
    d += (started ? 'L' : 'M') + xs(i).toFixed(1) + ' ' + ys(v).toFixed(1) + ' '
    started = true
  })
  return { label, color, unit, d, ultimo: vals[vals.length - 1], min, max }
}

/** Igual a `vitalsChart()` de index.html:7150-7159 — las 4 series si hay al menos 2 tomas en total. */
export function seriesVitales(data: VitalSign[]): SparkSerie[] {
  if (data.length < 2) return []
  const asc = [...data].reverse()
  return [
    spark(
      asc.map((x) => x.heart_rate),
      '#e5546b',
      'Frecuencia cardíaca',
      ' lpm'
    ),
    spark(
      asc.map((x) => x.bp_systolic),
      '#0f4d3d',
      'Presión sistólica',
      ' mmHg'
    ),
    spark(
      asc.map((x) => x.temperature),
      '#e0891e',
      'Temperatura',
      '°'
    ),
    spark(
      asc.map((x) => x.spo2),
      '#14654f',
      'Saturación',
      ' %'
    ),
  ].filter((s): s is SparkSerie => s !== null)
}

/** Igual al PAM redondeado que muestra `loadVitals()` (index.html:7172). */
export function presionArterialMedia(sistolica: number | null, diastolica: number | null): number | null {
  if (sistolica == null || diastolica == null) return null
  return Math.round((sistolica + 2 * diastolica) / 3)
}

export type DecisionRevisionReceta = { accion: 'proceder'; fallo: boolean } | { accion: 'preguntar'; alerta: RxValidarResponse; grave: boolean }

/**
 * La rama de decisión completa de `rxRevisar()` (index.html:5579-5588), separada
 * en una función pura para poder testear el **fail-open** sin Supabase ni Vue
 * (T4.urg.5) — riesgo alto marcado en `PLAN_MIGRACION.md` §5: si `rx_validar`
 * falló, o si no hubo alertas, la receta **sigue su curso** (`'proceder'`);
 * nunca se bloquea la emisión por esto. Solo cuando hay alertas de verdad se
 * pide confirmación (`'preguntar'`).
 */
export function decidirRevisionReceta(resultado: ResultadoRxValidar): DecisionRevisionReceta {
  if (resultado.fallo || !resultado.data) return { accion: 'proceder', fallo: true }
  const v = resultado.data
  if (v.ok === false || !v.hay_alertas) return { accion: 'proceder', fallo: false }
  const alergias = v.alergias || []
  const interacciones = v.interacciones || []
  const grave = alergias.length > 0 || interacciones.some((x) => x.severidad === 'grave')
  return { accion: 'preguntar', alerta: v, grave }
}

/** Igual al armado de `_rxCtx.resumen` de index.html:5635-5639 — lo que queda en la auditoría si se emite pese a la alerta. */
export function resumenAlertaReceta(alerta: RxValidarResponse): string {
  const alergias = alerta.alergias || []
  const interacciones = alerta.interacciones || []
  const duplicados = alerta.duplicados || []
  return [
    alergias.length ? 'alergia: ' + alergias.map((a) => a.medicamento).join(', ') : '',
    interacciones.length ? 'interaccion: ' + interacciones.map((x) => x.a + '+' + x.b + ' (' + x.severidad + ')').join('; ') : '',
    duplicados.length ? 'repetido: ' + duplicados.join(', ') : '',
  ]
    .filter(Boolean)
    .join(' | ')
    .slice(0, 900)
}

/** Igual al `latest` de `loadScales()` (index.html:7679-7680): la registro más reciente por escala. */
export function escalasVigentes(escalas: NursingScale[]): Partial<Record<TipoEscala, NursingScale>> {
  const latest: Partial<Record<TipoEscala, NursingScale>> = {}
  for (const s of escalas) if (!latest[s.scale]) latest[s.scale] = s
  return latest
}

/** Igual a `days` de `loadCatheters()` (index.html:7719). */
export function diasInstalado(installedAt: string | null, ahora: Date): number | null {
  if (!installedAt) return null
  return Math.max(0, Math.floor((ahora.getTime() - new Date(installedAt).getTime()) / 86400000))
}

/** Igual al cálculo de meses de `rxCargarPaciente()` (index.html:5413-5417): meses cumplidos a `hoy`. */
export function edadEnMeses(birthdate: string | null | undefined, hoy: Date): number | null {
  if (!birthdate) return null
  const [aa, mm, dd] = birthdate.split('-').map(Number)
  if (!aa || !mm || !dd) return null
  let meses = (hoy.getFullYear() - aa) * 12 + (hoy.getMonth() - (mm - 1))
  if (hoy.getDate() < dd) meses--
  return meses
}

/** Igual al "Usar en la receta" de `rxDosisPediatrica()` (index.html:5165-5168): `"min–max mg c/Nh (vía)"`. */
export function dosisPediatricaTexto(d: { por_toma_min?: number; por_toma_max?: number; tomas_dia?: number; via?: string }): string {
  const cada = d.tomas_dia ? Math.round(24 / d.tomas_dia) : null
  return `${d.por_toma_min}–${d.por_toma_max} mg${cada ? ' c/' + cada + 'h' : ''}` + (d.via ? ` (${d.via})` : '')
}

/** Mismo cálculo que `privado.resultado_cargar` para mostrar el estado mientras se escribe (la base guarda el definitivo). */
export function estadoValor(valor: string, refMin: number | null | undefined, refMax: number | null | undefined): 'bajo' | 'normal' | 'alto' | 'sin_rango' | 'no_numerico' {
  const t = valor.trim().replace(',', '.')
  if (!/^[-+]?\d+(\.\d+)?$/.test(t)) return 'no_numerico'
  const n = Number(t)
  if (refMin == null && refMax == null) return 'sin_rango'
  if (refMin != null && n < refMin) return 'bajo'
  if (refMax != null && n > refMax) return 'alto'
  return 'normal'
}

/** "70 – 99", "< 200", "> 40" o "" según qué límites tenga el rango. */
export function rangoTexto(refMin: number | null | undefined, refMax: number | null | undefined): string {
  if (refMin != null && refMax != null) return `${refMin} – ${refMax}`
  if (refMax != null) return `≤ ${refMax}`
  if (refMin != null) return `≥ ${refMin}`
  return ''
}
