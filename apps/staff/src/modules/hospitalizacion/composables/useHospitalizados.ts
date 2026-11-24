import { computed, ref } from 'vue'
import * as api from '../api'
import type { Admission } from '../types'

const PER_PAGE = 50

/**
 * El listado paginado — igual a `state.hosp*`/`loadHosp()` de index.html:8089-8132.
 * Estado singleton, mismo criterio que `useER()`.
 */
const admisiones = ref<Admission[]>([])
const busqueda = ref('')
const desde = ref('')
const hasta = ref('')
const mostrarDeAlta = ref(false)
const pagina = ref(1)
const cargando = ref(false)

export function useHospitalizados() {
  async function cargar(): Promise<void> {
    cargando.value = true
    try {
      admisiones.value = await api.cargarHospitalizados({ mostrarDeAlta: mostrarDeAlta.value, desde: desde.value, hasta: hasta.value })
    } catch {
      admisiones.value = []
    } finally {
      cargando.value = false
    }
  }

  /** Cualquier cambio de filtro vuelve a la página 1 — igual a `hospPage=1;loadHosp()` en cada `oninput`/`onchange`. */
  async function cambiarFiltro(): Promise<void> {
    pagina.value = 1
    await cargar()
  }

  /** Igual al filtrado por texto de `loadHosp()` (index.html:8101-8102). */
  const filtradas = computed(() => {
    const q = busqueda.value.trim().toLowerCase()
    if (!q) return admisiones.value
    return admisiones.value.filter((a) => {
      const p = a.patients
      return (p?.name || '').toLowerCase().includes(q) || (p?.document || '').toLowerCase().includes(q)
    })
  })

  const totalPaginas = computed(() => Math.max(1, Math.ceil(filtradas.value.length / PER_PAGE)))

  /** Igual al `slice` de paginación de `loadHosp()` (index.html:8105-8108), con el mismo ajuste si la página quedó fuera de rango. */
  const filas = computed(() => {
    const total = totalPaginas.value
    if (pagina.value > total) pagina.value = total
    const start = (pagina.value - 1) * PER_PAGE
    return filtradas.value.slice(start, start + PER_PAGE)
  })

  function paginaAnterior(): void {
    if (pagina.value > 1) pagina.value--
  }
  function paginaSiguiente(): void {
    if (pagina.value < totalPaginas.value) pagina.value++
  }

  /** Igual a `setAdmStatus()` — el `confirm()` para dar de alta lo pide el componente. */
  async function cambiarEstado(id: string, status: 'activo' | 'alta'): Promise<boolean> {
    try {
      await api.cambiarEstadoAdmision(id, status)
    } catch {
      return false
    }
    await cargar()
    return true
  }

  return { admisiones, busqueda, desde, hasta, mostrarDeAlta, pagina, cargando, filtradas, totalPaginas, filas, cargar, cambiarFiltro, paginaAnterior, paginaSiguiente, cambiarEstado }
}
