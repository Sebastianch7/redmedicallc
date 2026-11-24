import { ref } from 'vue'
import { sb } from '../../../core/supabase'
import { useEstadoStaff } from '../../../core/estado'
import type { Paciente } from '../types'

/**
 * Igual a `state.patients`/`loadPatients()` de index.html:2478-2482 — lista
 * compartida por varios módulos (agenda, agendamiento, control...), no solo
 * por la propia pantalla de "Pacientes" (T4.pacientes, todavía sin
 * construir). Se arranca acá, mínimo, porque `modules/agenda` ya la
 * necesita para el selector de paciente de una cita; T4.pacientes va a
 * ampliar este archivo con el resto (búsqueda, alta desde el modal propio,
 * ficha/historia/documentos) en vez de duplicarlo.
 */
const pacientes = ref<Paciente[]>([])
const cargando = ref(false)

export function usePacientes() {
  async function cargarPacientes(): Promise<void> {
    const { orgId } = useEstadoStaff()
    cargando.value = true
    const { data, error } = await sb
      .from('patients')
      .select('*')
      .eq('organization_id', orgId.value || '')
      .order('created_at', { ascending: false })
      .limit(2000)
    cargando.value = false
    if (error) return
    pacientes.value = (data as Paciente[]) || []
  }

  /** Igual al alta inline de `saveAppointment()` (index.html:3501-3507). */
  async function agregarPaciente(datos: { name: string; document: string; documentType?: string; phone: string }): Promise<Paciente> {
    const { orgId } = useEstadoStaff()
    const { data, error } = await sb
      .from('patients')
      .insert({
        organization_id: orgId.value || '',
        name: datos.name.trim(),
        document: datos.document.trim() || null,
        document_type: (datos.document.trim() && datos.documentType) || null,
        phone: datos.phone.trim() || null,
      })
      .select()
      .single()
    if (error) throw new Error(error.message)
    const p = data as Paciente
    pacientes.value = [p, ...pacientes.value]
    return p
  }

  /**
   * Alta completa de paciente — igual al paso 1 de `agendarNuevo()` de
   * index.html:6396-6400 (agendamiento/recepción, más campos que el alta
   * rápida de `agregarPaciente()` de arriba: correo, nacimiento, dirección).
   */
  async function crearPacienteCompleto(datos: {
    name: string
    document: string
    documentType?: string
    phone: string
    email: string
    birthdate: string
    address: string
  }): Promise<Paciente> {
    const { orgId } = useEstadoStaff()
    const { data, error } = await sb
      .from('patients')
      .insert({
        organization_id: orgId.value || '',
        name: datos.name.trim(),
        document: datos.document.trim() || null,
        document_type: (datos.document.trim() && datos.documentType) || null,
        phone: datos.phone.trim() || null,
        email: datos.email.trim() || null,
        birthdate: datos.birthdate || null,
        address: datos.address.trim() || null,
      })
      .select()
      .single()
    if (error) throw new Error(error.message)
    const p = data as Paciente
    pacientes.value = [p, ...pacientes.value]
    return p
  }

  /**
   * Trae de la base un paciente y lo reemplaza en la lista cargada. La lista
   * se carga una vez por sesión: sin esto, un teléfono cambiado en otra
   * pestaña (o por otra persona) seguía viejo en la agenda y en WhatsApp.
   */
  async function refrescarPaciente(id: string): Promise<Paciente | null> {
    const { data } = await sb.from('patients').select('*').eq('id', id).maybeSingle()
    if (!data) return null
    const p = data as Paciente
    const i = pacientes.value.findIndex((x) => x.id === id)
    if (i >= 0) pacientes.value.splice(i, 1, p)
    else pacientes.value = [p, ...pacientes.value]
    return p
  }

  return { pacientes, cargando, cargarPacientes, agregarPaciente, crearPacienteCompleto, refrescarPaciente }
}
