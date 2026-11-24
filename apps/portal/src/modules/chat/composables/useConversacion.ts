import { computed, ref, watch } from 'vue'
import { resolve } from '@redmedica/data-access'
import type { PortalInicio } from '../../../core/estado'
import { sb } from '../../../core/supabase'
import { useEstadoPortal } from '../../../core/estado'
import { useChatAbierto } from '../../../core/chatAbierto'

export interface MensajeChat {
  de: 'paciente' | 'medico' | string
  texto: string
  examen?: string
  fecha: string
}

/** Si el paciente puede escribirle a este médico: lo decide la base (`chat_permiso`), la misma regla que aplica al enviar. */
export interface PermisoChat {
  puede: boolean
  /** control_examenes: control abierto · respuesta: el médico le escribió hace menos de 7 días · consulta: por su plan. */
  alcance?: 'control_examenes' | 'respuesta' | 'consulta'
  /** Hasta cuándo puede responder (solo `respuesta`). */
  hasta?: string
  motivo?: string
}

interface ChatResponse {
  ok?: boolean
  error?: string
  mensajes?: MensajeChat[]
  permiso?: PermisoChat
}

interface EnviarResponse {
  ok?: boolean
  error?: string
}

/**
 * La conversación abierta — igual a `abrirChat()`/`pintarChat()`/`enviarMsg()`
 * de portal.html:1898-1947. `controlDe()` decide si se puede escribir: sin
 * control `abierto` con este médico el input queda deshabilitado — la base
 * lo rechazaría igual, pero apagar el botón explica por qué antes de que el
 * paciente escriba en vano.
 */
export function useConversacion() {
  const { medicoAbiertoId, senalRecarga, marcarAbierto } = useChatAbierto()

  const nombreMedico = ref('')
  const mensajes = ref<MensajeChat[]>([])
  const cargando = ref(false)
  const error = ref<string | null>(null)
  const enviando = ref(false)
  const mensajeEnvio = ref<string | null>(null)

  /**
   * Antes se decidía acá con "cualquier control abierto del paciente" (`controlDe()` de portal.html): el chat
   * con un médico mostraba "Control abierto" por el control con OTRO médico, y la base rechazaba el envío.
   */
  const permiso = ref<PermisoChat | null>(null)
  const puedeEscribir = computed(() => !!permiso.value?.puede)

  async function cargarMensajes(): Promise<void> {
    const { ficha } = useEstadoPortal()
    if (!ficha.value || !medicoAbiertoId.value) return
    // Solo la primera carga muestra "Cargando…": un mensaje que llega en vivo no vacía la conversación.
    cargando.value = !mensajes.value.length
    error.value = null
    const r = await resolve<ChatResponse>(sb.rpc('portal_chat', { p_patient: ficha.value, p_professional: medicoAbiertoId.value }))
    cargando.value = false
    if (!r.ok || !r.data.ok) {
      error.value = !r.ok ? r.error.message : r.data.error || 'No se pudo cargar.'
      return
    }
    mensajes.value = r.data.mensajes || []
    permiso.value = r.data.permiso || null
    // portal_chat marca leídos los mensajes del médico: el punto del Chat se pone al día.
    const { inicio } = useEstadoPortal()
    const i = await resolve<PortalInicio>(sb.rpc('portal_inicio', { p_patient: ficha.value }))
    if (i.ok) inicio.value = i.data
  }

  async function abrir(id: string, nombre: string): Promise<void> {
    marcarAbierto(id)
    nombreMedico.value = nombre
    mensajes.value = []
    permiso.value = null
    mensajeEnvio.value = null
    await cargarMensajes()
  }

  async function enviar(texto: string): Promise<void> {
    const t = texto.trim()
    if (!t) return
    const { ficha } = useEstadoPortal()
    if (!ficha.value || !medicoAbiertoId.value) return
    enviando.value = true
    const r = await resolve<EnviarResponse>(
      sb.rpc('portal_send_message', { p_patient: ficha.value, p_professional: medicoAbiertoId.value, p_body: t })
    )
    enviando.value = false
    if (!r.ok || !r.data.ok) {
      mensajeEnvio.value = !r.ok ? r.error.message : r.data.error || 'No se pudo enviar.'
      return
    }
    mensajeEnvio.value = null
    await cargarMensajes()
  }

  // Mensaje entrante en vivo (canal realtime de `core/useFicha.ts`) — igual
  // a `if(E.seccion==='chat' && CHAT_MED) pintarChat();` de portal.html:914.
  watch(senalRecarga, () => {
    if (medicoAbiertoId.value) cargarMensajes()
  })

  return { nombreMedico, mensajes, cargando, error, enviando, mensajeEnvio, permiso, puedeEscribir, abrir, enviar }
}
