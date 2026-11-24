import { ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from '../../../core/supabase'
import { useEstadoPortal, type Certificado } from '../../../core/estado'

interface CertificadosResponse {
  certificados?: Certificado[]
}

/** Igual a `CERT_TIPO` de portal.html:1791-1792. */
export const CERT_TIPO: Record<string, string> = {
  reposo: 'Reposo médico',
  asistencia: 'Constancia de asistencia',
  salud: 'Certificado de salud',
  libre: 'Certificado',
}

/**
 * Certificados guardados — igual a `cargarCertificados()` de
 * portal.html:1793-1808. Se cargan aparte del bundle (RPC propio
 * `portal_certificados`), igual que el original: no vienen en `portal_bundle`.
 */
export function useCertificados() {
  const { ficha } = useEstadoPortal()
  const cargando = ref(true)
  const error = ref<string | null>(null)
  const certificados = ref<Certificado[]>([])

  async function cargar(): Promise<void> {
    if (!ficha.value) return
    cargando.value = true
    error.value = null
    const r = await resolve<CertificadosResponse>(sb.rpc('portal_certificados', { p_patient: ficha.value }))
    cargando.value = false
    if (!r.ok) {
      error.value = r.error.message
      return
    }
    certificados.value = r.data.certificados || []
  }

  return { cargando, error, certificados, cargar }
}
