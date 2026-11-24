import { ref } from 'vue'

/**
 * Qué conversación de chat está abierta ahora mismo — separado en `core/`
 * (no en `modules/chat/`) para que `core/useFicha.ts` pueda avisarle que
 * llegó un mensaje nuevo por el canal realtime, sin que `core/` dependa de
 * `modules/chat/` ni al revés. Igual a `CHAT_MED` de portal.html:1898 +
 * el aviso de portal.html:913-914 (`if(E.seccion==='chat' && CHAT_MED)
 * pintarChat()`).
 */
const medicoAbiertoId = ref<string | null>(null)
const senalRecarga = ref(0)
/** Conversación que pidió abrir el aviso de mensaje nuevo; `Chat.vue` la abre al montarse y la limpia. */
const pendiente = ref<{ id: string; nombre: string } | null>(null)

export function useChatAbierto() {
  function marcarAbierto(id: string): void {
    medicoAbiertoId.value = id
  }
  /** Llamado por el canal realtime cuando entra un mensaje nuevo del médico. */
  function pedirRecarga(): void {
    senalRecarga.value++
  }
  function pedirAbrir(id: string, nombre: string): void {
    pendiente.value = { id, nombre }
  }
  function tomarPendiente(): { id: string; nombre: string } | null {
    const p = pendiente.value
    pendiente.value = null
    return p
  }
  return { medicoAbiertoId, senalRecarga, pendiente, marcarAbierto, pedirRecarga, pedirAbrir, tomarPendiente }
}
