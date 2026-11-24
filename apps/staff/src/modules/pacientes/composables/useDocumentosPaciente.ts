import { ref } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { useEstadoStaff } from '../../../core/estado'
import { armarBundleFHIR, eliminarDocumento, listarDocumentos, subirDocumento, urlFirmadaDocumento } from '../api'
import type { DocumentoPaciente } from '../types'

const documentos = ref<DocumentoPaciente[]>([])
const cargando = ref(false)
const subiendo = ref(false)

/**
 * "Documentos" (T4.pac.2, bucket `documentos`) + "Exportar historia (FHIR)"
 * (T4.pac.3) — igual a `renderDocumentos()`/`loadPatientDocs()`/
 * `uploadPatientDoc()`/`openPatientDoc()`/`deletePatientDoc()`/
 * `exportPatientFHIR()` de index.html:4610-4675 y :2041-2067.
 */
export function useDocumentosPaciente() {
  const { toast } = useNotify()
  const { orgId } = useEstadoStaff()

  async function cargar(patientId: string): Promise<void> {
    cargando.value = true
    try {
      documentos.value = await listarDocumentos(orgId.value || '', patientId)
    } finally {
      cargando.value = false
    }
  }

  /** Igual a `uploadPatientDoc()` de index.html:4648-4660 (máx. 25 MB). */
  async function subir(patientId: string, file: File): Promise<void> {
    if (file.size > 25 * 1024 * 1024) {
      toast('El archivo es muy grande (máx 25 MB)', 'err')
      return
    }
    subiendo.value = true
    try {
      await subirDocumento(orgId.value || '', patientId, file)
    } catch (e) {
      toast(e instanceof Error ? 'No se pudo subir: ' + e.message : 'No se pudo subir', 'err')
      return
    } finally {
      subiendo.value = false
    }
    toast('Documento subido', 'ok')
    await cargar(patientId)
  }

  async function abrir(path: string): Promise<void> {
    const url = await urlFirmadaDocumento(path)
    if (!url) {
      toast('No se pudo abrir el documento', 'err')
      return
    }
    window.open(url, '_blank')
  }

  async function eliminar(patientId: string, path: string): Promise<void> {
    if (!confirm('¿Eliminar este documento? No se puede deshacer.')) return
    try {
      await eliminarDocumento(path)
    } catch {
      toast('No se pudo eliminar', 'err')
      return
    }
    toast('Documento eliminado', 'ok')
    await cargar(patientId)
  }

  /** Igual a `exportPatientFHIR()` de index.html:2041-2067 — arma el Bundle en `api.ts`, la descarga es de navegador. */
  async function exportarFHIR(patientId: string): Promise<void> {
    let r: Awaited<ReturnType<typeof armarBundleFHIR>>
    try {
      r = await armarBundleFHIR(patientId)
    } catch (e) {
      toast(e instanceof Error ? 'No se pudo exportar: ' + e.message : 'No se pudo exportar', 'err')
      return
    }
    if (!r) {
      toast('Paciente no encontrado', 'err')
      return
    }
    const blob = new Blob([JSON.stringify(r.bundle, null, 2)], { type: 'application/fhir+json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = r.nombreArchivo
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    toast('Historia exportada en formato FHIR (base estándar)', 'ok')
  }

  return { documentos, cargando, subiendo, cargar, subir, abrir, eliminar, exportarFHIR }
}
