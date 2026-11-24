import { computed, ref } from 'vue'
import { clasificarClinicaLista } from '../helpers'
import { verificarClinicaLista } from '../api'
import type { ClinicaListaResultado, PuntoClinicaLista } from '../types'
import { sb } from '../../../core/supabase'
import { useEstadoStaff } from '../../../core/estado'
import { errorWhatsappLegible } from '../../../core/whatsapp'

const resultado = ref<ClinicaListaResultado | null>(null)
const cargando = ref(false)

/**
 * Punto agregado sobre el original: ¿están saliendo los avisos por WhatsApp?
 * Se arma acá (no en `clinica_lista()`) leyendo la cola de los últimos 7 días.
 */
async function revisarWhatsapp(): Promise<PuntoClinicaLista | null> {
  const { orgId } = useEstadoStaff()
  if (!orgId.value) return null
  const desde = new Date(Date.now() - 7 * 86400000).toISOString()
  const [cfg, cola] = await Promise.all([
    sb.from('whatsapp_config').select('activo').eq('organization_id', orgId.value).maybeSingle(),
    sb.from('notificaciones_salientes').select('estado,error,created_at').eq('organization_id', orgId.value).gte('created_at', desde).order('created_at', { ascending: false }),
  ])
  if (cfg.error || cola.error) return null
  const base = { titulo: 'Avisos por WhatsApp', critico: false, donde: 'Administración → Avisos de WhatsApp' }
  if (!cfg.data?.activo) return { ...base, listo: false, detalle: 'No están activados: los pacientes no reciben avisos automáticos de sus citas y resultados.' }
  const filas = (cola.data as Array<{ estado: string; error: string | null }> | null) || []
  const conError = filas.filter((f) => f.estado === 'fallido' || (f.estado === 'pendiente' && f.error))
  const enviados = filas.filter((f) => f.estado === 'enviado').length
  if (conError.length) {
    return { ...base, listo: false, detalle: `${conError.length} aviso(s) sin enviar en los últimos 7 días. ${errorWhatsappLegible(conError[0].error)}` }
  }
  return { ...base, listo: true, detalle: enviados ? `Funcionando: ${enviados} aviso(s) enviados en los últimos 7 días.` : 'Activados, sin errores en los últimos 7 días.' }
}

/** "¿Listos para atender?" — igual a `loadListo()` de index.html:9349-9412. */
export function useClinicaLista() {
  async function cargar(): Promise<void> {
    cargando.value = true
    try {
      const [r, wa] = await Promise.all([verificarClinicaLista(), revisarWhatsapp()])
      resultado.value = r.ok && wa ? { ...r, puntos: [...r.puntos, wa] } : r
    } finally {
      cargando.value = false
    }
  }

  const clasificacion = computed(() => (resultado.value?.ok ? clasificarClinicaLista(resultado.value.puntos) : null))

  return { resultado, cargando, clasificacion, cargar }
}
