import { ref } from 'vue'
import { sb } from './supabase'
import { SUPABASE_URL } from '@redmedica/supabase-client'

interface VideoTokenResponse {
  ok?: boolean
  error?: string
  dominio?: string
  sala?: string
  /** URL de external_api.js que entrega el servidor (Jitsi propio o JaaS). */
  script?: string
  token?: string
  nombre?: string
  titulo?: string
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type JitsiExternalApi = any

declare global {
  interface Window {
    JitsiMeetExternalAPI?: new (dominio: string, opciones: Record<string, unknown>) => JitsiExternalApi
  }
}

const abierta = ref(false)
const estado = ref('Pidiendo permiso…')
const contenedor = ref<HTMLElement | null>(null)

let jitsi: JitsiExternalApi | null = null
/**
 * Se pone en `true` al salir para que, si el script de Jitsi termina de
 * cargar DESPUÉS, `lanzar()` no haga nada — mismo fix que
 * `apps/portal/src/core/videollamada.ts` (T3.tele.4), acá replicado porque
 * `startVideoCall()` del original (index.html:3390-3440) tiene el mismo
 * riesgo de condición de carrera que tenía `entrarVideo()`.
 */
let cancelado = false

/**
 * Videollamada del lado del profesional — igual a `startVideoCall()`/
 * `endVideoCall()` de index.html:3390-3446. Mismo contrato de servidor que
 * `apps/portal` (Edge Function `video-token`, ya la llama el original con el
 * mismo `cita_id`): el servidor confirma que esta cuenta tiene permiso para
 * esta cita (profesional o paciente) y recién ahí entrega la sala, con un
 * token que vence — no hay enlace público dando vueltas.
 */
export function useVideollamada() {
  function setContenedor(el: HTMLElement | null): void {
    contenedor.value = el
  }

  async function entrar(citaId: string): Promise<void> {
    if (!citaId) return
    abierta.value = true
    cancelado = false
    estado.value = 'Pidiendo permiso…'

    let d: VideoTokenResponse
    try {
      const {
        data: { session },
      } = await sb.auth.getSession()
      if (!session) throw new Error('Sesión vencida. Volvé a entrar.')
      const r = await fetch(SUPABASE_URL + '/functions/v1/video-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
        body: JSON.stringify({ cita_id: citaId }),
      })
      d = await r.json()
    } catch (e) {
      d = { ok: false, error: e instanceof Error ? e.message : 'No se pudo contactar el servidor de video.' }
    }

    if (cancelado) return // se cerró mientras se pedía el permiso
    if (!d.ok) {
      estado.value = d.error || 'No se pudo abrir la videollamada.'
      return
    }

    const lanzar = (): void => {
      if (cancelado || !contenedor.value || !window.JitsiMeetExternalAPI) return
      try {
        estado.value = ''
        jitsi = new window.JitsiMeetExternalAPI(d.dominio!, {
          roomName: d.sala,
          jwt: d.token,
          parentNode: contenedor.value,
          width: '100%',
          height: '100%',
          userInfo: { displayName: d.nombre },
          configOverwrite: { prejoinPageEnabled: false, disableDeepLinking: true, subject: d.titulo || 'Consulta médica' },
          interfaceConfigOverwrite: { MOBILE_APP_PROMO: false },
        })
        jitsi.addEventListener('readyToClose', salir)
      } catch {
        estado.value = 'No se pudo iniciar el video.'
      }
    }

    if (window.JitsiMeetExternalAPI) {
      lanzar()
    } else {
      const s = document.createElement('script')
      // El servidor dice de dónde se carga (Jitsi propio: https://meet.redmedica.app/external_api.js).
      // El armado viejo (dominio + prefijo de la sala) solo vale para JaaS de 8x8.
      s.src = d.script || 'https://' + d.dominio + '/' + (d.sala || '').split('/')[0] + '/external_api.js'
      s.onload = lanzar
      s.onerror = () => {
        if (!cancelado) estado.value = 'No se pudo cargar el video (revisá tu conexión).'
      }
      document.head.appendChild(s)
    }
  }

  function salir(): void {
    cancelado = true
    try {
      jitsi?.dispose()
    } catch {
      /* ya se estaba cerrando */
    }
    jitsi = null
    abierta.value = false
    estado.value = 'Pidiendo permiso…'
  }

  return { abierta, estado, entrar, salir, setContenedor }
}
