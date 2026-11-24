import { ref } from 'vue'
import { SUPABASE_KEY, SUPABASE_URL } from '@redmedica/supabase-client'
import { sb } from './supabase'

/**
 * Pago en línea con Flow (Edge Function `pago-flow`): el paciente va al checkout alojado de Flow y vuelve al portal con
 * `?pago=confirmado|rechazado|pendiente`. La tarjeta nunca pasa por RedMédica (cap. 8 del alcance). El monto lo calcula
 * la base, no la app. Si la pasarela no está configurada, o la clínica no cobra en pesos, queda el pago por transferencia.
 */
const FUNCION = `${SUPABASE_URL}/functions/v1/pago-flow`
const configurada = ref<boolean | null>(null)
const yendo = ref(false)

export function usePagoOnline() {
  async function revisar(): Promise<boolean> {
    if (configurada.value !== null) return configurada.value
    try {
      const r = await fetch(`${FUNCION}?accion=estado`, { headers: { apikey: SUPABASE_KEY } })
      configurada.value = r.ok ? Boolean((await r.json()).configurada) : false
    } catch {
      configurada.value = false
    }
    return configurada.value
  }

  /** Arma el pago y lleva al checkout de Flow. Devuelve el error (y si conviene pagar a mano) si no se pudo. */
  async function pagar(datos: { concepto: 'plan_paciente' | 'teleconsulta'; plan?: string; cita_id?: string }): Promise<{ error: string; manual?: boolean } | null> {
    const { data } = await sb.auth.getSession()
    const token = data.session?.access_token
    if (!token) return { error: 'Tu sesión venció. Entrá de nuevo.' }
    yendo.value = true
    try {
      const r = await fetch(`${FUNCION}?accion=crear`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, apikey: SUPABASE_KEY },
        body: JSON.stringify(datos),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.ok || !j.url) {
        yendo.value = false
        return { error: j.error || 'No pudimos abrir el pago en línea.', manual: Boolean(j.manual) }
      }
      window.location.assign(j.url)
      return null
    } catch {
      yendo.value = false
      return { error: 'No pudimos conectar con la pasarela. Probá de nuevo en un rato.' }
    }
  }

  return { configurada, yendo, revisar, pagar }
}

/** Lee y limpia el `?pago=` con que vuelve de Flow. */
export function leerVueltaDePago(): { estado: 'confirmado' | 'rechazado' | 'pendiente'; concepto: string } | null {
  const u = new URL(window.location.href)
  const estado = u.searchParams.get('pago')
  if (!estado) return null
  const concepto = u.searchParams.get('concepto') || ''
  u.searchParams.delete('pago')
  u.searchParams.delete('concepto')
  window.history.replaceState(null, '', u.pathname + (u.search || '') + u.hash)
  return { estado: estado === 'confirmado' || estado === 'rechazado' ? estado : 'pendiente', concepto }
}
