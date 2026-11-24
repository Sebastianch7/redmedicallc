import { computed, ref } from 'vue'
import * as api from '../api'
import { ymd } from '../../agenda/fechaCalendario'
import type { ErVisit, TriageLevel } from '../types'

/**
 * El tablero de Urgencias — igual a `state.erVisits`/`state.erFilter`/
 * `state.erSearch`/`loadER()`/`renderERBoard()`/`toggleEsiFilter()` de
 * index.html:6465-6535. Estado singleton, mismo criterio que `useAgenda()`.
 */
const visitas = ref<ErVisit[]>([])
const fecha = ref(ymd(new Date()))
const busqueda = ref('')
const filtroEsi = ref<TriageLevel | 0 | null>(null)
const cargando = ref(false)

export function useER() {
  async function cargar(): Promise<void> {
    cargando.value = true
    try {
      visitas.value = await api.cargarER(fecha.value)
    } catch {
      visitas.value = []
    } finally {
      cargando.value = false
    }
  }

  function toggleFiltroEsi(lv: TriageLevel | 0): void {
    filtroEsi.value = filtroEsi.value === lv ? null : lv
  }

  /** Igual al conteo por nivel de `renderERBoard()` (index.html:6498-6500): solo las visitas activas (no finalizadas). */
  const activas = computed(() => visitas.value.filter((v) => v.status !== 'finalizado'))
  const conteosPorEsi = computed(() => {
    const c: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    for (const v of activas.value) c[v.triage_level || 0]++
    return c
  })

  /** Igual al filtrado de `renderERBoard()` (index.html:6510-6515). */
  const filas = computed(() => {
    const q = busqueda.value.trim().toLowerCase()
    return visitas.value.filter((v) => {
      if (filtroEsi.value !== null) {
        if ((v.triage_level || 0) !== filtroEsi.value) return false
        if (v.status === 'finalizado') return false
      }
      if (q) {
        const p = v.patients
        const n = (p?.name || '').toLowerCase()
        const doc = (p?.document || '').toLowerCase()
        if (!n.includes(q) && !doc.includes(q)) return false
      }
      return true
    })
  })

  return { visitas, fecha, busqueda, filtroEsi, cargando, cargar, toggleFiltroEsi, conteosPorEsi, filas }
}
