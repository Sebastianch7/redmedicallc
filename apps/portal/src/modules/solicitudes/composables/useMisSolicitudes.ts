import { computed, ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from '../../../core/supabase'
import { useEstadoPortal } from '../../../core/estado'
import { esAbierta, type Solicitud } from '../solicitudes'

/** Las solicitudes del paciente en la clínica activa (`portal_mis_solicitudes`): abiertas primero. */
export function useMisSolicitudes() {
  const cargando = ref(true)
  const error = ref<string | null>(null)
  const lista = ref<Solicitud[]>([])

  const abiertas = computed(() => lista.value.filter(esAbierta))
  const cerradas = computed(() => lista.value.filter((s) => !esAbierta(s)))

  async function cargar(): Promise<void> {
    const { ficha } = useEstadoPortal()
    if (!ficha.value) return
    cargando.value = !lista.value.length
    error.value = null
    const r = await resolve<{ ok?: boolean; error?: string; solicitudes?: Solicitud[] }>(
      sb.rpc('portal_mis_solicitudes', { p_patient: ficha.value })
    )
    cargando.value = false
    if (!r.ok || !r.data.ok) {
      error.value = !r.ok ? r.error.message : r.data.error || 'No se pudo cargar.'
      return
    }
    lista.value = r.data.solicitudes || []
  }

  return { cargando, error, abiertas, cerradas, cargar }
}
