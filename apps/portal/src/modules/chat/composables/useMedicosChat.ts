import { ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from '../../../core/supabase'
import { useEstadoPortal } from '../../../core/estado'

export interface MedicoChat {
  id: string
  nombre: string
  especialidad?: string
  ultima_atencion: string
  /** Mensajes del médico sin leer en esa conversación (el contador de la tarjeta). */
  sin_leer?: number
}

interface MedicosResponse {
  medicos?: MedicoChat[]
}

interface SolicitarResponse {
  ok?: boolean
  error?: string
}

/** Igual a `cargarMedicos()`/`pedirControl()` de portal.html:1875-1896. */
export function useMedicosChat() {
  const cargando = ref(true)
  const error = ref<string | null>(null)
  const medicos = ref<MedicoChat[]>([])

  async function cargar(): Promise<void> {
    const { ficha } = useEstadoPortal()
    if (!ficha.value) return
    // Solo la primera vez "Cargando…": refrescar los contadores no vacía la lista.
    cargando.value = !medicos.value.length
    error.value = null
    const r = await resolve<MedicosResponse>(sb.rpc('portal_mis_medicos', { p_patient: ficha.value }))
    cargando.value = false
    if (!r.ok) {
      error.value = r.error.message
      return
    }
    medicos.value = r.data.medicos || []
  }

  async function pedirControl(profId: string, nombre: string): Promise<string> {
    const { ficha } = useEstadoPortal()
    if (!ficha.value) return 'No se pudo enviar'
    const r = await resolve<SolicitarResponse>(
      sb.rpc('portal_solicitar', {
        p_patient: ficha.value,
        p_professional: profId,
        p_kind: 'control',
        p_detail: 'Pido un control con ' + nombre,
      })
    )
    if (!r.ok) return r.error.message
    return r.data.ok ? 'Pedido enviado. La clínica te va a dar una hora.' : r.data.error || 'No se pudo enviar'
  }

  return { cargando, error, medicos, cargar, pedirControl }
}
