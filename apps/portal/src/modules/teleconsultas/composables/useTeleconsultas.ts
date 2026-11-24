import { ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from '../../../core/supabase'
import { useFicha } from '../../../core/useFicha'

export interface TeleconsultaCita {
  cita_id: string
  medico?: string
  especialidad?: string
  clinica?: string
  clinica_id?: string
  ciudad?: string
  inicio: string
  motivo?: string
  origen?: 'doctoralia' | string
  requiere_pago?: boolean
  pago?: 'confirmado' | 'esperando' | 'rechazado' | string
  motivo_rechazo?: string
  precio?: number | string
  moneda?: string
  /** Nombre de la previsión con que se reservó (la tarifa de la cita sale de ahí). */
  prevision?: string | null
}

interface TeleconsultasResponse {
  ok?: boolean
  error?: string
  citas?: TeleconsultaCita[]
  usadas?: number
  tope?: number
}

interface CancelarResponse {
  ok?: boolean
  error?: string
  nota?: string
}

/** Igual a `cargarTeleconsultas()`/`cancelarTele()` de portal.html:2729-2795. */
export function useTeleconsultas() {
  const cargando = ref(true)
  const error = ref<string | null>(null)
  const citas = ref<TeleconsultaCita[]>([])
  const usadas = ref(0)
  const tope = ref(3)

  async function cargar(): Promise<void> {
    cargando.value = true
    error.value = null
    const r = await resolve<TeleconsultasResponse>(sb.rpc('portal_mis_teleconsultas'))
    cargando.value = false
    if (!r.ok || !r.data.ok) {
      error.value = !r.ok ? r.error.message : r.data.error || 'No se pudo cargar.'
      return
    }
    citas.value = r.data.citas || []
    usadas.value = r.data.usadas || 0
    tope.value = r.data.tope || 3
  }

  /** El motivo se pregunta con `prompt()`, igual al original — es opcional, `null` cancela la acción entera. */
  async function cancelar(citaId: string): Promise<void> {
    const motivo = window.prompt('¿Querés contarle a la clínica por qué la cancelás? (opcional)')
    if (motivo === null) return
    if (!window.confirm('¿Cancelar esta videollamada? El horario queda libre para otra persona.')) return
    const r = await resolve<CancelarResponse>(
      sb.rpc('portal_cancelar_teleconsulta', { p_appointment: citaId, p_motivo: motivo || undefined })
    )
    if (!r.ok || !r.data.ok) {
      window.alert(!r.ok ? r.error.message : r.data.error || 'No se pudo cancelar.')
      return
    }
    window.alert(r.data.nota || 'Cancelada.')
    await cargar()
    const { cargar: recargarFicha } = useFicha()
    await recargarFicha()
  }

  return { cargando, error, citas, usadas, tope, cargar, cancelar }
}
