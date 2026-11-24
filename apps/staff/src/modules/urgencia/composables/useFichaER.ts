import { computed, ref } from 'vue'
import type { Encuentro } from '@redmedica/domain-encuentro'
import * as api from '../api'
import { useER } from './useER'
import { useImpresionER } from './useImpresionER'
import { auditLogger } from '../../../core/audit'
import type { Disposition, ErVisit, TabFicha, TriageLevel } from '../types'

/**
 * La ficha de una urgencia con pestañas — igual a `enc`/`openERFicha()`/
 * `closeERFicha()`/`erTab()` de index.html:6582-6631 y :6763-6778, :6861+.
 * Solo las pestañas "Categorizador" y (parcialmente) "Dato médico" tienen
 * contenido real todavía — el resto son un aviso hasta su propia tarea.
 */
const abierta = ref(false)
const visita = ref<ErVisit | null>(null)
const tabActiva = ref<TabFicha>('dato')
const cargando = ref(false)

export function useFichaER() {
  const enc = computed<Encuentro | null>(() => (visita.value ? { kind: 'er', id: visita.value.id, patientId: visita.value.patient_id, professionalId: visita.value.professional_id } : null))

  /** Igual a `openERFicha()` de index.html:6585-6593 (sin el `_o`/`adm-ficha` — acá no hay dos fichas compartiendo un mismo nodo DOM, cada una es su propio componente). */
  async function abrir(id: string): Promise<void> {
    cargando.value = true
    const v = await api.cargarERVisita(id)
    cargando.value = false
    if (!v) return
    visita.value = v
    tabActiva.value = 'dato'
    abierta.value = true
    void auditLogger.recordReadAudit('ver_urgencia', 'er_visit', v.id, v.patient_id, 'Abrió la ficha de urgencias de ' + (v.patients?.name || ''))
  }

  /** Igual a `closeERFicha()` — vuelve al tablero y lo refresca (el `renderERBoard()` original ya tenía los datos en memoria; acá se vuelven a pedir, más simple y sin desincronizarse). */
  async function cerrar(): Promise<void> {
    abierta.value = false
    visita.value = null
    const { cargar } = useER()
    await cargar()
  }

  function cambiarTab(t: TabFicha): void {
    tabActiva.value = t
  }

  /** Igual al cuerpo de `setTriage()` (index.html:6804-6810) que toca el estado, sin el DOM. */
  async function elegirEsi(nivel: TriageLevel): Promise<boolean> {
    if (!visita.value) return false
    try {
      await api.setTriage(visita.value.id, nivel)
    } catch {
      return false
    }
    visita.value.triage_level = nivel
    return true
  }

  /** Igual a `saveCategorizacion()` de index.html:6818-6828. */
  async function guardarCategorizacion(motivo: string, box: string): Promise<boolean> {
    if (!visita.value) return false
    const esPrimeraCategorizacion = !!visita.value.triage_level && !visita.value.triaged_at
    try {
      await api.guardarCategorizacion(visita.value.id, { motivo, box, esPrimeraCategorizacion })
    } catch {
      return false
    }
    visita.value.chief_complaint = motivo.trim() || null
    visita.value.box = box.trim() || null
    if (esPrimeraCategorizacion) visita.value.triaged_at = new Date().toISOString()
    return true
  }

  /** Igual a `saveERData()` de index.html:7817-7826. */
  async function guardarDatosAtencion(motivo: string, profId: string | null, triageLevel: TriageLevel | null): Promise<boolean> {
    if (!visita.value) return false
    const esPrimeraCategorizacion = !!triageLevel && !visita.value.triaged_at
    try {
      await api.guardarDatosAtencion(visita.value.id, { motivo, profId, triageLevel, esPrimeraCategorizacion })
    } catch {
      return false
    }
    visita.value.chief_complaint = motivo.trim() || null
    visita.value.professional_id = profId
    visita.value.triage_level = triageLevel
    if (esPrimeraCategorizacion) visita.value.triaged_at = new Date().toISOString()
    return true
  }

  /** Igual a `saveERHypothesis()` de index.html:7836-7840. */
  async function guardarHipotesis(texto: string): Promise<boolean> {
    if (!visita.value) return false
    try {
      await api.guardarHipotesis(visita.value.id, texto)
    } catch {
      return false
    }
    visita.value.hypothesis = texto.trim() || null
    return true
  }

  /** Igual a `saveERDiagnosis()` de index.html:7829-7834. */
  async function guardarDiagnostico(texto: string): Promise<boolean> {
    if (!visita.value) return false
    try {
      await api.guardarDiagnostico(visita.value.id, texto)
    } catch {
      return false
    }
    visita.value.diagnosis = texto.trim() || null
    return true
  }

  /** Igual a `saveERDispo()` de index.html:7843-7846. */
  async function guardarDisposicion(dispo: Disposition | null): Promise<void> {
    if (!visita.value) return
    visita.value.disposition = dispo
    await api.guardarDisposicion(visita.value.id, dispo)
  }

  /** Igual a `finalizeER()` de index.html:7863-7878, incluido el `modal2()` de impresión conjunta (T4.urg.8). */
  async function finalizar(): Promise<{ ok: boolean; error?: string }> {
    if (!visita.value) return { ok: false }
    if (!visita.value.disposition) return { ok: false, error: 'Elegí un destino para finalizar' }
    try {
      await api.finalizarAtencion(visita.value.id, visita.value.disposition)
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'No se pudo finalizar' }
    }
    visita.value.status = 'finalizado'
    visita.value.finished_at = new Date().toISOString()
    useImpresionER().abrirModalFinalizado()
    return { ok: true }
  }

  /** Igual a `reopenER()` de index.html:7882-7886. */
  async function reabrir(): Promise<boolean> {
    if (!visita.value) return false
    try {
      await api.reabrirAtencion(visita.value.id)
    } catch {
      return false
    }
    visita.value.status = 'en_atencion'
    visita.value.finished_at = null
    return true
  }

  /** Igual a `deleteERVisit()` de index.html:7889-7894. */
  async function eliminarVisita(): Promise<boolean> {
    if (!visita.value) return false
    if (!confirm('¿Eliminar este ingreso de urgencia? Se borra todo lo cargado.')) return false
    try {
      await api.eliminarERVisita(visita.value.id)
    } catch {
      return false
    }
    await cerrar()
    return true
  }

  return {
    abierta,
    visita,
    tabActiva,
    cargando,
    enc,
    abrir,
    cerrar,
    cambiarTab,
    elegirEsi,
    guardarCategorizacion,
    guardarDatosAtencion,
    guardarHipotesis,
    guardarDiagnostico,
    guardarDisposicion,
    finalizar,
    reabrir,
    eliminarVisita,
  }
}
