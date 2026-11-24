import { ref } from 'vue'
import { sb } from '../../../core/supabase'

const adminUnlocked = ref(false)
const modalAbierto = ref(false)
const clave = ref('')
const error = ref('')
const verificando = ref(false)
let alDesbloquear: (() => void) | null = null

/**
 * "Clave de jefatura" — gate para *entrar* al módulo Administración, igual
 * a `openAdminModule()`/`submitAdminPin()` de index.html:9068-9106. Distinto
 * de `ADM_TABS` (T4.adm.1, qué pestañas ve cada rol *dentro* del panel):
 * esto es un PIN opcional a nivel de organización, verificado en el
 * servidor (`hay_clave_jefatura`/`verificar_clave_jefatura`, con freno de
 * fuerza bruta ahí — nunca viaja la clave real al navegador para comparar).
 * Si la clínica no configuró clave, no bloquea nada. `adminUnlocked` es
 * puramente en memoria (como `let adminUnlocked=false` del original): se
 * pierde al recargar la página, no persiste entre sesiones.
 *
 * **Hallazgo real (2026-09-07):** este gate no se portó en T4.adm.1 —
 * `Sidebar.vue` llamaba directo a `mostrarModulo('administracion')`. Se
 * corrige acá, sin reabrir T4.adm.1 (mismo criterio que otros hallazgos de
 * esta sesión: se arregla donde vive y se documenta en el registro de
 * decisiones de `SPRINT.md`).
 */
export function useClaveJefatura() {
  async function intentarAbrir(callback: () => void): Promise<void> {
    if (adminUnlocked.value) {
      callback()
      return
    }
    let hayClave = false
    try {
      const { data } = await sb.rpc('hay_clave_jefatura')
      hayClave = !!data
    } catch {
      // Igual al `catch(e){}` del original: si falla la consulta, no bloquea.
    }
    if (!hayClave) {
      callback()
      return
    }
    alDesbloquear = callback
    clave.value = ''
    error.value = ''
    modalAbierto.value = true
  }

  function cerrar(): void {
    modalAbierto.value = false
    alDesbloquear = null
  }

  /** Igual a `submitAdminPin()` de index.html:9094-9105. */
  async function verificar(): Promise<void> {
    verificando.value = true
    error.value = ''
    let r: { ok?: boolean; error?: string } | null
    try {
      const { data } = await sb.rpc('verificar_clave_jefatura', { p_clave: clave.value })
      r = data as { ok?: boolean; error?: string } | null
    } catch {
      r = { ok: false, error: 'No se pudo verificar. Probá de nuevo.' }
    }
    verificando.value = false
    if (r && r.ok) {
      adminUnlocked.value = true
      const cb = alDesbloquear
      cerrar()
      cb?.()
      return
    }
    error.value = (r && r.error) || 'Clave incorrecta.'
    clave.value = ''
  }

  return { modalAbierto, clave, error, verificando, intentarAbrir, cerrar, verificar }
}
