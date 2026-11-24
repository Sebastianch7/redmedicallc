import { ymd } from '../agenda/fechaCalendario'
import { STATUS } from '../agenda/constants'
import { PRECIO_CATS } from './constants'
import type { AppointmentRawDiario, AppointmentRawInicio, CashMovement, CashMovementRawInicio, ClasificacionClinicaLista, DatosDiario, DatosFinanzas, DatosInicio, PuntoClinicaLista, RangoFechas, ResultadoParsePrecios } from './types'

/** Igual a `fmtMoney()` de index.html:9128. */
export function fmtMoney(n: number): string {
  return (Number(n) || 0).toLocaleString('es-VE', { maximumFractionDigits: 2 })
}

/**
 * Igual al cálculo de la pestaña "Inicio" dentro de `loadAdmin()`
 * (index.html:9143-9234) — separado en una función pura para poder
 * testearlo sin Supabase. `apptList` ya viene filtrado al periodo (igual al
 * `appts` del original); `allAppts` es *todas* las citas históricas (solo
 * para `firstByPat`, igual al `allAppts` del original); `cashList` ya viene
 * filtrado al periodo.
 */
export function calcularInicio(apptList: AppointmentRawInicio[], allAppts: Array<{ patient_id: string | null; starts_at: string }>, cashList: CashMovementRawInicio[], rango: RangoFechas, extra: { patCount: number; erNow: number; hospNow: number; consCount: number }): DatosInicio {
  const fromISO = new Date(rango.desde + 'T00:00:00').toISOString()
  const toISO = new Date(rango.hasta + 'T23:59:59.999').toISOString()

  const byStatus: Record<string, number> = {}
  const byProf: Record<string, { name: string; total: number; atendidas: number; noshow: number; cancel: number }> = {}
  const byHour: Record<number, number> = {}

  apptList.forEach((a) => {
    byStatus[a.status] = (byStatus[a.status] || 0) + 1
    const dd = new Date(a.starts_at)
    byHour[dd.getHours()] = (byHour[dd.getHours()] || 0) + 1
    if (a.professional_id) {
      const pn = a.professionals?.name || '—'
      const bp = byProf[a.professional_id] || (byProf[a.professional_id] = { name: pn, total: 0, atendidas: 0, noshow: 0, cancel: 0 })
      bp.total++
      if (a.status === 'atendida') bp.atendidas++
      if (a.status === 'no_asistio') bp.noshow++
      if (a.status === 'cancelada') bp.cancel++
    }
  })
  const atendidas = byStatus['atendida'] || 0
  const noshow = byStatus['no_asistio'] || 0
  const totalAppt = apptList.length || 1
  const pctAtencion = Math.round((100 * atendidas) / totalAppt)
  const pctNoShow = Math.round((100 * noshow) / totalAppt)

  const firstByPat: Record<string, string> = {}
  allAppts.forEach((a) => {
    if (a.patient_id) {
      if (!firstByPat[a.patient_id] || a.starts_at < firstByPat[a.patient_id]) firstByPat[a.patient_id] = a.starts_at
    }
  })
  const countByPat: Record<string, number> = {}
  apptList.forEach((a) => {
    if (a.patient_id) countByPat[a.patient_id] = (countByPat[a.patient_id] || 0) + 1
  })
  const seenPeriod = new Set(Object.keys(countByPat))
  let pacNuevos = 0
  seenPeriod.forEach((pid) => {
    const f = firstByPat[pid]
    if (f && f >= fromISO && f <= toISO) pacNuevos++
  })
  const pacRecurrentes = seenPeriod.size - pacNuevos

  let ingresos = 0
  let egresos = 0
  cashList.forEach((m) => {
    const amt = Number(m.amount_usd != null ? m.amount_usd : m.amount) || 0
    if (m.kind === 'ingreso') ingresos += amt
    else egresos += amt
  })

  const dayMap: Record<string, number> = {}
  apptList.forEach((a) => {
    const d = ymd(new Date(a.starts_at))
    dayMap[d] = (dayMap[d] || 0) + 1
  })
  const dayRows = []
  const curd = new Date(rango.desde + 'T00:00:00')
  const endd = new Date(rango.hasta + 'T00:00:00')
  let guard = 0
  while (curd <= endd && guard < 400) {
    const d = ymd(curd)
    dayRows.push({ label: d.slice(8) + '/' + d.slice(5, 7), value: dayMap[d] || 0 })
    curd.setDate(curd.getDate() + 1)
    guard++
  }

  const statusRows = Object.keys(STATUS)
    .map((k) => ({ label: STATUS[k].label, value: byStatus[k] || 0, color: STATUS[k].color }))
    .filter((r) => r.value > 0)
  const profRows = Object.values(byProf)
    .map((p) => ({ label: p.name, value: p.atendidas }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 12)
  const hourRows = []
  for (let h = 7; h <= 20; h++) hourRows.push({ label: String(h), value: byHour[h] || 0 })

  return {
    kpis: {
      pacientesRegistrados: extra.patCount,
      citasPeriodo: apptList.length,
      atendidas,
      noshow,
      pctAtencion,
      pctNoShow,
      pacientesAtendidos: seenPeriod.size,
      pacNuevos,
      pacRecurrentes,
      consultas: extra.consCount,
      enUrgencia: extra.erNow,
      hospitalizados: extra.hospNow,
      ingresos,
      egresos,
      ingresosNetos: ingresos - egresos,
    },
    statusRows,
    profRows,
    dayRows,
    hourRows,
  }
}

/**
 * Igual a `preciosParsear()` de index.html:9560-9578 — "Pegar desde Excel":
 * columnas separadas por tabulación (o `;`), en el orden Nombre·Precio·
 * Categoría·Código; categoría inválida u omitida cae en "otro".
 */
export function parsearPreciosExcel(texto: string): ResultadoParsePrecios {
  const txt = (texto || '').trim()
  if (!txt) return { filas: [], errores: ['No pegaste nada.'] }
  const cats = Object.keys(PRECIO_CATS)
  const filas: ResultadoParsePrecios['filas'] = []
  const errores: string[] = []
  txt.split('\n').forEach((linea, i) => {
    if (!linea.trim()) return
    const c = linea.split(/\t|;/).map((x) => x.trim())
    const nombre = c[0]
    const precio = parseFloat((c[1] || '').replace(/[^\d.,-]/g, '').replace(',', '.'))
    if (!nombre) {
      errores.push(`Fila ${i + 1}: sin nombre.`)
      return
    }
    if (!(precio >= 0)) {
      errores.push(`Fila ${i + 1} ("${nombre}"): el precio "${c[1] || ''}" no se entiende.`)
      return
    }
    let cat = (c[2] || '').toLowerCase()
    if (!cats.includes(cat)) cat = 'otro'
    filas.push({ name: nombre, price: precio, category: cat, code: c[3] || null })
  })
  return { filas, errores }
}

/** Igual a `numOrNull()` de index.html:4576. */
export function numOrNull(v: string | null | undefined): number | null {
  const s = (v == null ? '' : String(v)).trim()
  if (s === '') return null
  const n = Number(s.replace(',', '.'))
  return Number.isNaN(n) ? null : n
}

/**
 * Igual a la parte de "Finanzas" dentro de `loadAdmin()` (index.html:9183-9187,
 * :9236-9247): categorías de ingreso/egreso y el total neto, a partir de los
 * movimientos de caja ya filtrados al periodo.
 */
export function calcularFinanzas(list: CashMovement[]): DatosFinanzas {
  let ingresos = 0
  let egresos = 0
  const byCat: Record<string, number> = {}
  const byCatEg: Record<string, number> = {}
  list.forEach((m) => {
    const amt = Number(m.amount_usd != null ? m.amount_usd : m.amount) || 0
    const c = m.category || 'Sin categoría'
    if (m.kind === 'ingreso') {
      ingresos += amt
      byCat[c] = (byCat[c] || 0) + amt
    } else {
      egresos += amt
      byCatEg[c] = (byCatEg[c] || 0) + amt
    }
  })
  const catRows = Object.entries(byCat)
    .map(([k, v]) => ({ label: k, value: v }))
    .sort((a, b) => b.value - a.value)
  const catEgRows = Object.entries(byCatEg)
    .map(([k, v]) => ({ label: k, value: v }))
    .sort((a, b) => b.value - a.value)
  return { ingresos, egresos, neto: ingresos - egresos, movimientos: list, catRows, catEgRows }
}

/**
 * Igual a la parte de "Diario" dentro de `loadAdmin()` (index.html:9250-9251,
 * :9253-9261) — siempre sobre las citas de *hoy*, independiente del filtro
 * de fecha del toolbar (a diferencia de "Inicio"/"Finanzas").
 */
export function calcularDiario(todayList: AppointmentRawDiario[]): DatosDiario {
  const todayByStatus: Record<string, number> = {}
  todayList.forEach((a) => {
    todayByStatus[a.status] = (todayByStatus[a.status] || 0) + 1
  })
  const statusRows = Object.keys(STATUS)
    .map((k) => ({ label: STATUS[k].label, value: todayByStatus[k] || 0, color: STATUS[k].color }))
    .filter((r) => r.value > 0)
  return {
    citasHoy: todayList.length,
    atendidasHoy: todayByStatus['atendida'] || 0,
    agendadasConfirmadas: (todayByStatus['agendada'] || 0) + (todayByStatus['confirmada'] || 0),
    noShowHoy: todayByStatus['no_asistio'] || 0,
    statusRows,
  }
}

/**
 * Igual a la clasificación + semáforo de `loadListo()` (index.html:9356-9366)
 * — separada del RPC para poder testear las 3 combinaciones (bloquea/casi/
 * listos) sin Supabase.
 */
export function clasificarClinicaLista(puntos: PuntoClinicaLista[]): ClasificacionClinicaLista {
  const faltanCriticos = puntos.filter((p) => !p.listo && p.critico)
  const faltanMenores = puntos.filter((p) => !p.listo && !p.critico)
  const listos = puntos.filter((p) => p.listo)

  const semaforo = faltanCriticos.length
    ? { c: '#b0413e', bg: '#fde8e6', borde: '#f0b4ae', t: 'Todavía no', d: `Hay ${faltanCriticos.length} cosa(s) que hay que resolver antes de atender a un paciente real.` }
    : faltanMenores.length
      ? { c: '#8a5300', bg: '#fff4d6', borde: '#f0d089', t: 'Casi', d: `Lo esencial está. Quedan ${faltanMenores.length} detalle(s) que conviene cerrar.` }
      : { c: '#0b6b3a', bg: '#e3f5ea', borde: '#a8d9bd', t: 'Listos', d: 'Todo lo que revisa este chequeo está en orden.' }

  return { faltanCriticos, faltanMenores, listos, semaforo }
}

/** Igual a `ctrlDateTime()` de index.html:5873 — usado en "Pagos por verificar". */
export function ctrlDateTime(s: string): string {
  const d = new Date(s)
  return d.toLocaleDateString('es-VE', { day: '2-digit', month: 'short' }) + ' ' + d.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })
}
