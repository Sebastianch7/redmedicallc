import { computed, reactive, ref } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { can } from '../../../core/roleAccess'
import { cargarFichaPaciente, eliminarPaciente, guardarFichaPaciente } from '../api'
import { usePacientes } from './usePacientes'
import type { Paciente, TabFichaPaciente } from '../types'

const abierta = ref(false)
const pacienteId = ref<string | null>(null)
const paciente = ref<Paciente | null>(null)
const cargando = ref(false)
const tabActiva = ref<TabFichaPaciente>('ficha')
const form = reactive({ name: '', document: '', documentType: '', birthdate: '', sex: '', bloodType: '', phone: '', email: '', address: '', allergies: '', medicalHistory: '', notes: '' })
const guardando = ref(false)

/**
 * Ficha del paciente (T4.pac.1) — igual a `openPatientDetail()`/`renderFicha()`/
 * `saveFicha()`/`deletePatientFromFicha()` de index.html:4579-4599, :4677-4824.
 * Singleton global (se abre desde el buscador de Agenda, desde Control
 * médico, o desde cualquier otra pantalla — nunca hay más de una ficha
 * abierta a la vez, igual que el `modal()` único del original).
 */
export function useFichaPaciente() {
  const { toast } = useNotify()
  const puedeEliminar = computed(() => can('eliminarAdmin'))

  function cargarForm(p: Paciente): void {
    form.name = p.name || ''
    form.document = p.document || ''
    form.documentType = p.document_type || ''
    form.birthdate = p.birthdate || ''
    form.sex = p.sex || ''
    form.bloodType = p.blood_type || ''
    form.phone = p.phone || ''
    form.email = p.email || ''
    form.address = p.address || ''
    form.allergies = p.allergies || ''
    form.medicalHistory = p.medical_history || ''
    form.notes = p.notes || ''
  }

  /** Igual a `openPatientDetail()` de index.html:4579-4582: siempre trae la ficha fresca del servidor, no de un caché ya cargado. */
  async function abrir(id: string, tab: TabFichaPaciente = 'ficha'): Promise<void> {
    pacienteId.value = id
    tabActiva.value = tab
    abierta.value = true
    cargando.value = true
    paciente.value = await cargarFichaPaciente(id)
    cargando.value = false
    if (!paciente.value) {
      toast('No se pudo abrir la ficha', 'err')
      cerrar()
      return
    }
    cargarForm(paciente.value)
  }

  function cerrar(): void {
    abierta.value = false
    pacienteId.value = null
    paciente.value = null
  }

  function cambiarTab(t: TabFichaPaciente): void {
    tabActiva.value = t
  }

  /** Igual a `saveFicha()` de index.html:4802-4816. */
  async function guardar(): Promise<{ ok: boolean; error?: string }> {
    if (!pacienteId.value) return { ok: false }
    const name = form.name.trim()
    if (!name) return { ok: false, error: 'El nombre no puede quedar vacío' }
    guardando.value = true
    try {
      await guardarFichaPaciente(pacienteId.value, {
        name,
        document: form.document.trim() || null,
        document_type: (form.document.trim() && form.documentType) || null,
        birthdate: form.birthdate || null,
        sex: form.sex || null,
        blood_type: form.bloodType.trim() || null,
        phone: form.phone.trim() || null,
        email: form.email.trim() || null,
        address: form.address.trim() || null,
        allergies: form.allergies.trim() || null,
        medical_history: form.medicalHistory.trim() || null,
        notes: form.notes.trim() || null,
      })
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Error al guardar' }
    } finally {
      guardando.value = false
    }
    const { cargarPacientes } = usePacientes()
    await cargarPacientes()
    return { ok: true }
  }

  /**
   * Igual a `deletePatientFromFicha()` de index.html:4818-4823 (T4.pac.7) — con un paciente que
   * tiene historia clínica asociada, el `DELETE` real no borra nada (RLS lo filtra en silencio,
   * 0 filas afectadas, sin `error`), pero el original solo mira `error` y no la cantidad de filas
   * afectadas, así que igual muestra "Paciente eliminado" aunque el registro siga intacto —
   * inconsistencia real del legacy, verificada contra el backend y preservada tal cual acá, no una
   * regresión de la migración. El dato en sí nunca se pierde; lo que falla es el mensaje.
   */
  async function eliminar(): Promise<void> {
    if (!pacienteId.value) return
    if (!confirm('¿Eliminar este paciente y toda su historia clínica? No se puede deshacer.')) return
    try {
      await eliminarPaciente(pacienteId.value)
    } catch (e) {
      toast(e instanceof Error ? 'No se pudo eliminar: ' + e.message : 'No se pudo eliminar', 'err')
      return
    }
    const { cargarPacientes } = usePacientes()
    await cargarPacientes()
    toast('Paciente eliminado', 'ok')
    cerrar()
  }

  return { abierta, pacienteId, paciente, cargando, tabActiva, form, guardando, puedeEliminar, abrir, cerrar, cambiarTab, guardar, eliminar }
}
