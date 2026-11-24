import { computed, ref } from 'vue'
import { cargarMensajesEntrantes, marcarMensajeEntranteLeido } from '../api'
import type { MensajeEntranteWhatsapp } from '../types'

const mensajes = ref<MensajeEntranteWhatsapp[]>([])
const cargando = ref(false)

/**
 * Respuestas del paciente por WhatsApp (texto libre y botones de respuesta
 * rápida) — ver `PLAN_WHATSAPP_META.md` §2.4. No existe en el original.
 */
export function useMensajesEntrantes() {
  async function cargar(): Promise<void> {
    cargando.value = true
    try {
      mensajes.value = await cargarMensajesEntrantes()
    } finally {
      cargando.value = false
    }
  }

  async function marcarLeido(id: string): Promise<void> {
    await marcarMensajeEntranteLeido(id)
    await cargar()
  }

  const sinLeer = computed(() => mensajes.value.filter((m) => !m.leido))
  const leidos = computed(() => mensajes.value.filter((m) => m.leido))

  return { mensajes, cargando, sinLeer, leidos, cargar, marcarLeido }
}
