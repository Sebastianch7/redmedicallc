import { computed, ref } from 'vue'
import * as api from '../api'
import { END_HOUR_BASE, PX_PER_MIN, START_HOUR_BASE, TOP_PAD } from '../constants'
import { addDays, startOfWeek, ymd } from '../fechaCalendario'
import type { Bloqueo, Cita, SalaItem, TramoHorario } from '../types'

export type VistaCalendario = 'week' | 'day'

/**
 * Estado de la agenda — singleton, igual criterio que el resto de la app
 * (una sola grilla visible a la vez). Reemplaza `state.appointments`/
 * `weekStart`/`dayDate`/`calView`/`filterProf`/`horarios`/`bloqueos`/`sala`
 * de index.html.
 */
const citas = ref<Cita[]>([])
const weekStart = ref<Date>(startOfWeek(new Date()))
const dayDate = ref<Date>(new Date())
const calView = ref<VistaCalendario>('week')
const filterProf = ref<string>('')
const horarios = ref<TramoHorario[]>([])
const bloqueos = ref<Bloqueo[]>([])
const sala = ref<SalaItem[]>([])
const cargando = ref(false)

/** Igual a `START_HOUR`/`END_HOUR`/`TOTAL_MIN`/`GRID_H`, recalculados por `computeGridRange()` (index.html:1699-1710). */
const startHour = ref(START_HOUR_BASE)
const endHour = ref(END_HOUR_BASE)
const totalMin = computed(() => (endHour.value - startHour.value) * 60)
const gridH = computed(() => totalMin.value * PX_PER_MIN + TOP_PAD + 6)

function computeGridRange(appts: Cita[]): void {
  let minH = START_HOUR_BASE
  let maxH = END_HOUR_BASE
  appts.forEach((a) => {
    const s = new Date(a.starts_at)
    if (!isNaN(s.getTime())) minH = Math.min(minH, s.getHours())
    const e = new Date(a.ends_at || a.starts_at)
    if (!isNaN(e.getTime())) {
      const eh = e.getHours() + (e.getMinutes() > 0 ? 1 : 0)
      maxH = Math.max(maxH, eh)
    }
  })
  startHour.value = Math.max(0, Math.min(minH, START_HOUR_BASE))
  endHour.value = Math.min(24, Math.max(maxH, END_HOUR_BASE))
}

async function cargarContextoAgenda(): Promise<void> {
  const desde = ymd(calView.value === 'day' ? dayDate.value : weekStart.value)
  const hasta = ymd(addDays(calView.value === 'day' ? dayDate.value : weekStart.value, 7))
  const r = await api.cargarContexto(desde, hasta)
  horarios.value = r.horarios
  bloqueos.value = r.bloqueos
  sala.value = r.sala
}

/** Igual a `refreshAppointments()`/`loadAppointments()` combinados. */
async function cargarCitas(): Promise<void> {
  cargando.value = true
  try {
    citas.value = await api.cargarCitas(weekStart.value, addDays(weekStart.value, 7))
    await cargarContextoAgenda()
  } finally {
    cargando.value = false
  }
}

/** Igual a `navCal()` de index.html:2979-2988. */
async function navegar(dir: number): Promise<void> {
  if (calView.value === 'day') {
    dayDate.value = addDays(dayDate.value, dir)
    const ws = startOfWeek(dayDate.value)
    if (ymd(ws) !== ymd(weekStart.value)) {
      weekStart.value = ws
      await cargarCitas()
    }
  } else {
    weekStart.value = addDays(weekStart.value, dir * 7)
    await cargarCitas()
  }
}

/** Igual a `setCalView()` de index.html:2991-3000. */
async function elegirVista(v: VistaCalendario): Promise<void> {
  calView.value = v
  if (v === 'day') {
    const ws = startOfWeek(dayDate.value)
    if (ymd(ws) !== ymd(weekStart.value)) {
      weekStart.value = ws
      await cargarCitas()
    }
  }
}

async function irAHoy(): Promise<void> {
  dayDate.value = new Date()
  weekStart.value = startOfWeek(new Date())
  await cargarCitas()
}

export function useAgenda() {
  return {
    citas,
    weekStart,
    dayDate,
    calView,
    filterProf,
    horarios,
    bloqueos,
    sala,
    cargando,
    startHour,
    endHour,
    totalMin,
    gridH,
    computeGridRange,
    cargarCitas,
    cargarContextoAgenda,
    navegar,
    elegirVista,
    irAHoy,
  }
}
