import { computed, ref } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { ymd } from '../../agenda/fechaCalendario'
import { admTabsPermitidas, puedeVerTab } from '../../../core/roleAccess'
import { cargarDatosInicio } from '../api'
import type { AdmTabId, DatosInicio } from '../types'

const tabActiva = ref<AdmTabId>('inicio')
const desde = ref('')
const hasta = ref('')
const datosInicio = ref<DatosInicio | null>(null)
const cargando = ref(false)
/** Sube cada vez que se aplica el filtro de fechas: las pestañas que dependen del periodo (suspensiones, pacientes, crecimiento) recargan al verlo cambiar. */
const versionRango = ref(0)

/**
 * Shell de "Panel de dirección" — igual a `admShowTab()`/`applyRole()`
 * (index.html:9322-9340, :2404-2413) y al filtro de fecha de
 * `showModule('administracion')` (index.html:5864). Solo la pestaña
 * "Inicio" trae datos reales por ahora (T4.adm.1); el resto de las 20
 * pestañas del riel quedan con su panel vacío hasta su propia tarea
 * (T4.adm.2 precios/farmacia, T4.adm.3 finanzas/diario, T4.adm.4 pagos,
 * T4.adm.6 "listo") — igual al patrón de `FichaAdmision.vue` con
 * "Evolución médica"/"Historial".
 */
export function useAdministracion() {
  const { toast } = useNotify()

  function tabsPermitidas(): string[] | null {
    return admTabsPermitidas()
  }

  /** Igual a index.html:5864: solo pone el default la primera vez que se entra, no pisa lo que el usuario ya haya elegido. */
  function inicializarRangoPorDefecto(): void {
    if (desde.value) return
    const d = new Date()
    desde.value = ymd(new Date(d.getFullYear(), d.getMonth(), 1))
    hasta.value = ymd(d)
  }

  async function cargar(): Promise<void> {
    versionRango.value++
    cargando.value = true
    try {
      datosInicio.value = await cargarDatosInicio({ desde: desde.value, hasta: hasta.value })
    } finally {
      cargando.value = false
    }
  }

  /**
   * Igual a las últimas líneas de `applyRole()` (index.html:2412):
   * `if(permitidas!==null && permitidas.length) admShowTab(permitidas[0])`
   * — si la pestaña activa no le corresponde al rol (ej. `secretaria` nunca
   * ve "inicio", que es el default), la reemplaza por la primera permitida.
   */
  function asegurarTabValida(): void {
    const permitidas = tabsPermitidas()
    if (permitidas !== null && permitidas.length && !permitidas.includes(tabActiva.value)) {
      tabActiva.value = permitidas[0] as AdmTabId
    }
  }

  /** Igual a index.html:9322-9323: gating defensivo (los botones ya vienen ocultos por rol, esto es la segunda barrera). */
  function cambiarTab(id: AdmTabId): void {
    if (!puedeVerTab(id)) {
      toast('Esa sección es de dirección.', 'err')
      return
    }
    tabActiva.value = id
    if (id === 'inicio') void cargar()
  }

  /** Igual a `admQuick()` de index.html:10603-10609. */
  function rangoRapido(kind: 'mes' | 'mesant' | number): void {
    const now = new Date()
    let from: Date
    let to: Date
    if (kind === 'mes') {
      from = new Date(now.getFullYear(), now.getMonth(), 1)
      to = now
    } else if (kind === 'mesant') {
      from = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      to = new Date(now.getFullYear(), now.getMonth(), 0)
    } else {
      from = new Date(now)
      from.setDate(from.getDate() - Number(kind))
      to = now
    }
    desde.value = ymd(from)
    hasta.value = ymd(to)
    void cargar()
  }

  return {
    tabActiva,
    desde,
    hasta,
    datosInicio,
    versionRango,
    cargando: computed(() => cargando.value),
    tabsPermitidas,
    inicializarRangoPorDefecto,
    asegurarTabValida,
    cargar,
    cambiarTab,
    rangoRapido,
  }
}
