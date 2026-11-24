import { ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from '../../../core/supabase'
import { useEstadoPortal } from '../../../core/estado'

type TipoAviso = 'info' | 'ok' | 'warn' | 'err'
interface Mensaje {
  tipo: TipoAviso
  texto: string
}

interface OpinarResponse {
  ok: boolean
  error?: string
  mensaje?: string
}
interface ControlElegirResponse {
  ok: boolean
  error?: string
  nota?: string
}
interface SolicitarResponse {
  ok: boolean
  error?: string
}

/**
 * Lógica propia de la vista Inicio — igual a portal.html:987-1119,1357-1366
 * (opinar sobre una consulta, avisos de la clínica, control de exámenes,
 * pedido de historial completo). La carga del bundle (`E.datos`/`E.inicio`)
 * es de `core/useFicha.ts`: la usan varios módulos, no solo este.
 */
export function useInicio() {
  const { datos, paraOpinar, avisos, controles, ficha } = useEstadoPortal()

  /* ---------- Opinar ---------- */
  const puntaje = ref(0)
  const opTexto = ref('')
  const opMensaje = ref<Mensaje | null>(null)
  const opEnviando = ref(false)

  /** Mismo tapado que hace la base al publicar: inicial y asteriscos por palabra. */
  function nombreAMedias(): string {
    const n = datos.value?.paciente?.nombre || 'Paciente'
    return String(n)
      .trim()
      .split(/\s+/)
      .map((w) => w[0] + '*'.repeat(Math.max(w.length - 1, 0)))
      .join(' ')
  }

  function elegirEstrellas(n: number): void {
    puntaje.value = n
  }

  async function enviarOpinion(citaId: string): Promise<void> {
    if (!puntaje.value) {
      opMensaje.value = { tipo: 'err', texto: 'Elegí de una a cinco estrellas.' }
      return
    }
    opEnviando.value = true
    const r = await resolve<OpinarResponse>(
      sb.rpc('portal_opinar', { p_appointment: citaId, p_puntaje: puntaje.value, p_texto: opTexto.value.trim() || undefined })
    )
    opEnviando.value = false
    if (!r.ok || !r.data.ok) {
      opMensaje.value = { tipo: 'err', texto: !r.ok ? r.error.message : r.data.error || 'No pudimos enviar tu opinión.' }
      return
    }
    puntaje.value = 0
    opTexto.value = ''
    // Que vea que se envió antes de que el bloque desaparezca — si sacamos la
    // cita de la lista de inmediato, el recuadro se esfuma y parece que se
    // perdió lo que escribió.
    opMensaje.value = { tipo: 'ok', texto: r.data.mensaje || 'Gracias. Tu opinión ya está publicada.' }
    setTimeout(() => {
      paraOpinar.value = paraOpinar.value.filter((x) => x.cita_id !== citaId)
      opMensaje.value = null
    }, 1800)
  }

  function saltarOpinion(): void {
    puntaje.value = 0
    opMensaje.value = null
    paraOpinar.value = paraOpinar.value.slice(1)
  }

  /* ---------- Avisos ---------- */
  async function marcarAvisosLeidos(): Promise<void> {
    if (!ficha.value) return
    try {
      await sb.rpc('portal_avisos', { p_patient: ficha.value, p_marcar: true })
      avisos.value = []
    } catch {
      /* best-effort, igual que el original */
    }
  }

  /* ---------- Control de exámenes ---------- */
  async function elegirControl(id: string, modalidad: 'chat' | 'presencial'): Promise<{ ok: boolean; texto: string }> {
    const r = await resolve<ControlElegirResponse>(sb.rpc('portal_control_elegir', { p_control: id, p_modalidad: modalidad }))
    if (!r.ok || !r.data.ok) {
      return { ok: false, texto: !r.ok ? r.error.message : r.data.error || 'No pudimos guardar tu elección.' }
    }
    const c = controles.value.find((x) => x.id === id)
    if (c) {
      c.estado = modalidad === 'chat' ? 'abierto' : 'cerrado'
      c.modalidad = modalidad
    }
    return { ok: true, texto: r.data.nota || 'Listo.' }
  }

  /* ---------- Pedir historial completo ---------- */
  const histMensaje = ref<Mensaje | null>(null)
  const histEnviando = ref(false)

  async function pedirHistorial(): Promise<void> {
    if (!ficha.value) return
    histEnviando.value = true
    histMensaje.value = { tipo: 'info', texto: 'Enviando…' }
    const r = await resolve<SolicitarResponse>(
      sb.rpc('portal_solicitar', {
        p_patient: ficha.value,
        // El RPC real acepta `p_professional=null` para pedidos sin médico
        // puntual (portal.html:1360-1361); el tipo generado lo marca como
        // `string` no-nulo porque la introspección no refleja el DEFAULT
        // de la función — cast puntual, no un patrón a repetir.
        p_professional: null as unknown as string,
        p_kind: 'historial',
        p_detail: 'El paciente pide acceso a su historial completo desde el portal',
      })
    )
    histEnviando.value = false
    if (!r.ok || !r.data.ok) {
      histMensaje.value = { tipo: 'warn', texto: !r.ok ? r.error.message : r.data.error || 'No pudimos enviar el pedido.' }
      return
    }
    histMensaje.value = { tipo: 'ok', texto: 'Pedido enviado. La clínica te va a responder.' }
  }

  return {
    puntaje,
    opTexto,
    opMensaje,
    opEnviando,
    nombreAMedias,
    elegirEstrellas,
    enviarOpinion,
    saltarOpinion,
    marcarAvisosLeidos,
    elegirControl,
    histMensaje,
    histEnviando,
    pedirHistorial,
  }
}
