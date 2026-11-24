import { ref } from 'vue'
import * as api from '../api'
import { useEstadoStaff } from '../../../core/estado'
import { imprimirEnPapel } from '../../../core/imprimir'
import { altaCompletaERHtml, indicacionesERHtml, resumenERHtml } from '../impresionER'

/**
 * Estado del modal post-"Fin Consulta" — igual a `modal2()` de `finalizeER()`
 * (index.html:7870-7878). Singleton: solo hay una ficha ER abierta a la vez.
 */
const modalFinalizadoAbierto = ref(false)

export function useImpresionER() {
  function abrirModalFinalizado(): void {
    modalFinalizadoAbierto.value = true
  }

  /** Igual al botón "Cerrar sin imprimir"/la `×` de `modal2()`. */
  function cerrarModalFinalizado(): void {
    modalFinalizadoAbierto.value = false
  }

  /** Igual a `printERSummary()` de index.html:7040-7074 (botón "Imprimir atención" del header). */
  async function imprimirResumen(erVisitId: string): Promise<boolean> {
    const datos = await api.cargarDatosImpresionER(erVisitId)
    if (!datos) return false
    const { org } = useEstadoStaff()
    imprimirEnPapel(resumenERHtml(datos, org.value || {}))
    return true
  }

  /** Igual a `printAltaCompletaER()` de index.html:7076-7135 (botón del modal post-finalizar). */
  async function imprimirAltaCompleta(erVisitId: string): Promise<boolean> {
    const datos = await api.cargarDatosImpresionER(erVisitId)
    if (!datos) return false
    const { org, userName } = useEstadoStaff()
    imprimirEnPapel(altaCompletaERHtml(datos, org.value || {}, userName.value))
    return true
  }

  /** Igual a `printIndicacionesER()` de index.html:6981-6992 (botón "Imprimir" de "Indicaciones de alta"). */
  async function imprimirIndicaciones(erVisitId: string): Promise<{ ok: boolean; error?: string }> {
    const datos = await api.cargarDatosImpresionER(erVisitId)
    if (!datos) return { ok: false, error: 'No se pudo cargar la atención' }
    const { org } = useEstadoStaff()
    const html = indicacionesERHtml(datos, org.value || {})
    if (!html) return { ok: false, error: 'No hay indicaciones cargadas todavía' }
    imprimirEnPapel(html)
    return { ok: true }
  }

  return { modalFinalizadoAbierto, abrirModalFinalizado, cerrarModalFinalizado, imprimirResumen, imprimirAltaCompleta, imprimirIndicaciones }
}
