/**
 * Geometría pura de la grilla — separada de los componentes para poder
 * traducir exacto la matemática de posiciones absolutas del original
 * (index.html:2510-2800) sin que se mezcle con el DOM imperativo que allá
 * armaba a mano. Nada acá es reactivo: los componentes llaman a estas
 * funciones dentro de `computed()`.
 */
import { PX_PER_MIN, TOP_PAD } from './constants'
import { hhmmMin } from './fechaCalendario'
import type { Bloqueo, Cita, TramoHorario } from './types'

/** Igual a `tramosDe()` de index.html:2510-2514. */
export function tramosDe(horarios: TramoHorario[], profId: string | null, date: Date): TramoHorario[] {
  const dow = date.getDay()
  return horarios.filter((h) => h.professional_id === profId && h.dow === dow)
}

/** Igual a `bloqueosDe()` de index.html:2515-2521. */
export function bloqueosDe(bloqueos: Bloqueo[], profId: string | null, date: Date): Bloqueo[] {
  const d0 = new Date(date)
  d0.setHours(0, 0, 0, 0)
  const d1 = new Date(d0)
  d1.setDate(d1.getDate() + 1)
  return bloqueos.filter((b) => (b.professional_id === null || b.professional_id === profId) && b.d1 < d1 && b.d2 > d0)
}

/** Igual a `huecoBloqueado()` de index.html:2578-2582. */
export function huecoBloqueado(bloqueos: Bloqueo[], profId: string | null, date: Date, mins: number): Bloqueo | null {
  const t = new Date(date)
  t.setHours(0, 0, 0, 0)
  t.setMinutes(mins)
  return bloqueos.find((b) => (b.professional_id === null || b.professional_id === profId) && b.d1 <= t && b.d2 > t) || null
}

export interface FranjaFondo {
  top: number
  height: number
}
export interface EtiquetaBox {
  top: number
  texto: string
}
export interface BloqueoVisible {
  top: number
  height: number
  tipo: string
  motivo: string | null
}

export interface FondoColumna {
  diaCerrado: boolean
  franjasCerradas: FranjaFondo[]
  etiquetas: EtiquetaBox[]
  bloqueos: BloqueoVisible[]
}

/** Igual a `pintarFondo()` de index.html:2523-2573, sin los `appendChild` — devuelve los datos, el componente arma los `<div>`. */
export function fondoColumna(
  horarios: TramoHorario[],
  bloqueosState: Bloqueo[],
  profId: string | null,
  date: Date,
  startHour: number,
  totalMin: number
): FondoColumna {
  const tramos = profId ? tramosDe(horarios, profId, date) : []
  const tieneAlguno = !!profId && horarios.some((h) => h.professional_id === profId)

  const franjasCerradas: FranjaFondo[] = []
  const etiquetas: EtiquetaBox[] = []
  let diaCerrado = false

  if (tieneAlguno && !tramos.length) {
    diaCerrado = true
  }
  if (tramos.length) {
    const abiertos = tramos
      .map((t): [number, number] => [hhmmMin(t.desde) - startHour * 60, hhmmMin(t.hasta) - startHour * 60])
      .filter((r) => r[1] > 0 && r[0] < totalMin)
      .map((r): [number, number] => [Math.max(0, r[0]), Math.min(totalMin, r[1])])
      .sort((a, b) => a[0] - b[0])
    let cursor = 0
    abiertos.forEach(([a, b]) => {
      if (a > cursor) franjasCerradas.push({ top: cursor * PX_PER_MIN + TOP_PAD, height: (a - cursor) * PX_PER_MIN })
      cursor = Math.max(cursor, b)
    })
    if (cursor < totalMin) franjasCerradas.push({ top: cursor * PX_PER_MIN + TOP_PAD, height: (totalMin - cursor) * PX_PER_MIN })

    tramos.forEach((t) => {
      if (!t.box) return
      const a = Math.max(0, hhmmMin(t.desde) - startHour * 60)
      etiquetas.push({ top: a * PX_PER_MIN + TOP_PAD + 2, texto: t.box })
    })
  }

  const bloqueosVisibles: BloqueoVisible[] = bloqueosDe(bloqueosState, profId, date)
    .map((b): BloqueoVisible | null => {
      const d0 = new Date(date)
      d0.setHours(0, 0, 0, 0)
      const ini = Math.max(0, (b.d1.getTime() - d0.getTime()) / 60000 - startHour * 60)
      const fin = Math.min(totalMin, (b.d2.getTime() - d0.getTime()) / 60000 - startHour * 60)
      if (fin <= ini) return null
      return { top: ini * PX_PER_MIN + TOP_PAD, height: (fin - ini) * PX_PER_MIN, tipo: b.tipo, motivo: b.motivo }
    })
    .filter((b): b is BloqueoVisible => b !== null)

  return { diaCerrado, franjasCerradas, etiquetas, bloqueos: bloqueosVisibles }
}

export interface CitaPosicionada {
  a: Cita
  col: number
  ncols: number
}

/** Igual a `layoutDay()` de index.html:2747-2771: columnas lado a lado cuando dos citas se superponen. */
export function layoutDay(appts: Cita[]): CitaPosicionada[] {
  const items = appts
    .map((a) => {
      const s = new Date(a.starts_at).getTime()
      let e = new Date(a.ends_at).getTime()
      if (!(e > s)) e = s + 15 * 60000
      return { a, s, e, col: 0, ncols: 1 }
    })
    .sort((x, y) => x.s - y.s || x.e - y.e)

  let cluster: typeof items = []
  let clusterEnd = -1
  function flush(): void {
    const colsEnd: number[] = []
    cluster.forEach((it) => {
      let placed = false
      for (let c = 0; c < colsEnd.length; c++) {
        if (it.s >= colsEnd[c]) {
          it.col = c
          colsEnd[c] = it.e
          placed = true
          break
        }
      }
      if (!placed) {
        it.col = colsEnd.length
        colsEnd.push(it.e)
      }
    })
    cluster.forEach((it) => (it.ncols = colsEnd.length))
    cluster = []
    clusterEnd = -1
  }
  for (const it of items) {
    if (cluster.length && it.s >= clusterEnd) flush()
    cluster.push(it)
    clusterEnd = Math.max(clusterEnd, it.e)
  }
  if (cluster.length) flush()

  return items.map((it) => ({ a: it.a, col: it.col, ncols: it.ncols }))
}

export interface GeometriaCita {
  top: number
  height: number
  left: string
  width: string
  zIndex: number
}

/** Igual a las líneas de posición de `apptEl()` (index.html:2776-2793). */
export function geometriaCita(a: Cita, col: number, ncols: number, startHour: number): GeometriaCita {
  const start = new Date(a.starts_at)
  const end = new Date(a.ends_at)
  const top = (start.getHours() * 60 + start.getMinutes() - startHour * 60) * PX_PER_MIN
  const dur = Math.max(15, (end.getTime() - start.getTime()) / 60000)
  const w = 100 / ncols
  return {
    top: Math.max(0, top) + TOP_PAD,
    height: Math.max(ncols >= 2 ? 46 : 20, dur * PX_PER_MIN - 2),
    left: `calc(${col * w}% + 2px)`,
    width: `calc(${w}% - 3px)`,
    zIndex: 10 + col,
  }
}
