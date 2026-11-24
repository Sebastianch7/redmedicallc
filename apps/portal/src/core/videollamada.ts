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
 * Se pone en `true` al desmontar/salir para que, si el script de Jitsi
 * termina de cargar DESPUÉS, `lanzar()` no haga nada — igual al riesgo
 * documentado en PLAN_MIGRACION.md §5 (portal.html:2940-2947 no lo hacía:
 * si el paciente cerraba antes de que cargara el script externo, `lanzar()`
 * se ejecutaba igual sobre un contenedor que ya no estaba en pantalla).
 */
let cancelado = false

/**
 * Videollamada — igual a `entrarVideo()`/`salirVideo()` de portal.html:2894-2952.
 * No hay enlace público: el servidor confirma que esta cuenta es la
 * paciente de esta cita y recién ahí entrega la sala, con un permiso que
 * vence (Edge Function `video-token`).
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
      if (!session) throw new Error('Se venció tu sesión. Entrá de nuevo.')
      const r = await fetch(SUPABASE_URL + '/functions/v1/video-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
        body: JSON.stringify({ cita_id: citaId }),
      })
      d = await r.json()
    } catch (e) {
      d = { ok: false, error: e instanceof Error ? e.message : 'No pudimos conectarte.' }
    }

    if (cancelado) return // se cerró mientras se pedía el permiso
    if (!d.ok) {
      estado.value = d.error || 'No pudimos abrir la videollamada.'
      return
    }

    const lanzar = (): void => {
      // El fix del riesgo documentado: si ya se cerró o el contenedor no
      // está, no se crea nada.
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
        if (!cancelado) estado.value = 'No se pudo cargar el video. Revisá tu conexión.'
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
