import { computed, ref } from 'vue'
import { useEstadoStaff } from '../../../core/estado'
import { tienePermiso } from '../../../core/roleAccess'
import { cargarPagos, contarPagosPendientes, decidirPagoRpc } from '../api'
import type { Pago, ResultadoPagoRpc } from '../types'

const pendientes = ref(0)
const modalAbierto = ref(false)
const lista = ref<Pago[]>([])
const cargando = ref(false)
let intervalId: ReturnType<typeof setInterval> | null = null


/**
 * "Pagos por verificar" — igual a `refrescarCampanaPagos()`/`openPagos()`/
 * `cargarPagos()`/`decidirPago()` de index.html:8858-8940, :9050-9063. La
 * campanita del topbar (`campana-pagos`) y la pestaña "Pagos por verificar"
 * de Administración abren el mismo modal — dos entradas al mismo lugar,
 * igual que el original.
 */
export function usePagos() {
  const { orgId } = useEstadoStaff()

  const mostrarCampana = computed(() => tienePermiso('pagos_ver') && pendientes.value > 0)
  const textoCampana = computed(() => (pendientes.value > 99 ? '99+' : String(pendientes.value)))

  /** Igual a `refrescarCampanaPagos()` de index.html:8868-8877. */
  async function refrescarBadge(): Promise<void> {
    if (!tienePermiso('pagos_ver')) {
      pendientes.value = 0
      return
    }
    pendientes.value = await contarPagosPendientes()
  }

  /** Igual al `setInterval(...,60000)` de index.html:5893, arrancado una sola vez. */
  function iniciarRefrescoAutomatico(): void {
    void refrescarBadge()
    if (intervalId) return
    intervalId = setInterval(() => {
      if (orgId.value) void refrescarBadge()
    }, 60000)
  }

  async function cargar(): Promise<void> {
    cargando.value = true
    try {
      lista.value = await cargarPagos(orgId.value || '')
    } finally {
      cargando.value = false
    }
  }

  function abrir(): void {
    modalAbierto.value = true
    void cargar()
  }

  function cerrar(): void {
    modalAbierto.value = false
  }

  /** Igual a `decidirPago()` de index.html:9050-9063 (el `prompt()`/`confirm()` los pide el componente). */
  async function decidir(id: string, confirmar: boolean, motivo: string | null): Promise<ResultadoPagoRpc> {
    const r = await decidirPagoRpc(id, confirmar, motivo)
    if (r.ok) {
      await cargar()
      await refrescarBadge()
    }
    return r
  }

  return { pendientes, mostrarCampana, textoCampana, modalAbierto, lista, cargando, refrescarBadge, iniciarRefrescoAutomatico, cargar, abrir, cerrar, decidir }
}
