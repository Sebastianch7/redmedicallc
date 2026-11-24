import { ref } from 'vue'
import type { Encuentro } from '@redmedica/domain-encuentro'
import * as api from '../api'
import { NOTE_LABELS } from '../constants'
import { auditLogger } from '../../../core/audit'
import type { NotaClinica, TipoNota } from '../types'

/**
 * Notas clínicas de un tipo (anamnesis/examen físico/evolución/tratamiento/
 * indicaciones al alta) — igual a `loadNotes()`/`addNote()`/`deleteNote()`
 * de index.html:6868-6904. A diferencia de `useVitales()`/`useER()`, **no**
 * es un singleton de módulo: "Dato médico" muestra 5 paneles de este tipo a
 * la vez, cada uno con su propia lista — cada `PanelNotas.vue` llama a esta
 * función una vez y se queda con su propia instancia.
 */
export function useNotas(kind: TipoNota) {
  const notas = ref<NotaClinica[]>([])
  const cargando = ref(false)
  const texto = ref('')

  async function cargar(enc: Encuentro): Promise<void> {
    cargando.value = true
    notas.value = await api.cargarNotas(enc, kind)
    cargando.value = false
  }

  /** Igual a `addNote()` de index.html:6887-6897 (el profesional es el elegido en "Datos de la atención", o el de la visita si no se tocó). */
  async function agregar(enc: Encuentro, profId: string | null): Promise<boolean> {
    const content = texto.value.trim()
    if (!content) return false
    let id: string
    try {
      id = await api.agregarNota(enc, kind, content, profId)
    } catch {
      return false
    }
    texto.value = ''
    await cargar(enc)
    void auditLogger.recordAudit('crear_' + kind, 'clinical_note', id, enc.patientId, 'Agregó ' + NOTE_LABELS[kind])
    return true
  }

  async function eliminar(enc: Encuentro, id: string): Promise<void> {
    try {
      await api.eliminarNota(id)
    } catch {
      return
    }
    await cargar(enc)
  }

  return { notas, cargando, texto, cargar, agregar, eliminar }
}
