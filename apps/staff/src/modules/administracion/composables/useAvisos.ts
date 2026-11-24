import { computed, ref } from 'vue'
import { cargarAvisosPendientes, marcarAvisoManual, reintentarAviso } from '../api'
import type { AvisoSaliente } from '../types'

const avisos = ref<AvisoSaliente[]>([])
const cargando = ref(false)

/** Pantalla "Avisos de WhatsApp" — funcionalidad nueva, ver `PLAN_WHATSAPP_META.md` §8. No existe en el original. */
export function useAvisos() {
  async function cargar(): Promise<void> {
    cargando.value = true
    try {
      avisos.value = await cargarAvisosPendientes()
    } finally {
      cargando.value = false
    }
  }

  async function reintentar(id: string, telefono?: string | null): Promise<void> {
    await reintentarAviso(id, telefono)
    await cargar()
  }

  async function marcarManual(id: string): Promise<void> {
    await marcarAvisoManual(id)
    await cargar()
  }

  const pendientes = computed(() => avisos.value.filter((a) => a.estado === 'pendiente' || a.estado === 'enviando'))
  const fallidos = computed(() => avisos.value.filter((a) => a.estado === 'fallido'))
  const enviados = computed(() => avisos.value.filter((a) => a.estado === 'enviado' || a.estado === 'manual'))

  return { avisos, cargando, pendientes, fallidos, enviados, cargar, reintentar, marcarManual }
}
