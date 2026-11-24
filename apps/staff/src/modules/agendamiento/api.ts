import { sb } from '../../core/supabase'
import { useEstadoStaff } from '../../core/estado'
import { auditLogger } from '../../core/audit'
import { toISO, ymd } from '../agenda/fechaCalendario'
import { cambiarEstadoRpc, type RespuestaEstado } from '../agenda/api'
import type { EstadoCita } from '../agenda/types'
import type { CitaRecepDia, PacienteBusqueda } from './types'

/** Igual al `select` de `cargarRecepHoy()` (index.html:6154-6160): todas las citas de hoy, sin filtrar por profesional. */
export async function cargarRecepHoy(): Promise<CitaRecepDia[]> {
  const hoy = ymd(new Date())
  const desde = new Date(hoy + 'T00:00:00').toISOString()
  const hasta = new Date(hoy + 'T23:59:59.999').toISOString()
  const { data, error } = await sb
    .from('appointments')
    .select('id,starts_at,ends_at,status,reason,arrived_at,attended_at,is_telemedicine,sobrecupo,cancel_reason,patient_id,professional_id,patients(name,document,phone),professionals(name)')
    .gte('starts_at', desde)
    .lte('starts_at', hasta)
    .order('starts_at')
  if (error) throw new Error(error.message)
  return (data as unknown as CitaRecepDia[]) || []
}

/** Igual a la llamada RPC de `recepEstado()` (index.html:6245) — mismo RPC `agenda_estado` que `modules/agenda`, reusado tal cual. */
export async function cambiarEstadoRecepcion(apptId: string, estado: EstadoCita, motivo: string | null): Promise<RespuestaEstado> {
  return cambiarEstadoRpc(apptId, estado, motivo)
}

/** Igual a `agSearch()` de index.html:6253-6268 (mismo saneo del texto libre). */
export async function buscarPacientes(q: string): Promise<PacienteBusqueda[]> {
  const { orgId } = useEstadoStaff()
  const safe = (q || '').replace(/[%,()*]/g, '').trim()
  if (!safe) return []
  const { data, error } = await sb
    .from('patients')
    .select('id,name,document,phone')
    .eq('organization_id', orgId.value || '')
    .or(`name.ilike.%${safe}%,document.ilike.%${safe}%`)
    .order('name')
    .limit(30)
  if (error) throw new Error('Error al buscar.')
  return (data as PacienteBusqueda[]) || []
}

export interface DatosConsulta {
  profId: string
  reason: string
  date: string
  time: string
  slotMinutes: number
}

/** Igual a la rama "consulta" de `agendarNuevo()`/`agIngresarExistente()` (index.html:6405-6417 y :6351-6357). */
export async function crearConsulta(patientId: string, d: DatosConsulta): Promise<void> {
  const { orgId } = useEstadoStaff()
  const starts = toISO(d.date, d.time)
  const ends = new Date(new Date(starts).getTime() + d.slotMinutes * 60000).toISOString()
  const { error } = await sb
    .from('appointments')
    .insert({ organization_id: orgId.value || '', professional_id: d.profId, patient_id: patientId, starts_at: starts, ends_at: ends, reason: d.reason.trim() || null, status: 'agendada' })
  if (error) throw new Error(error.message)
}

/** Igual a la rama "urgencia" (index.html:6419-6424 y :6370-6373): sin médico — se asigna solo al abrir la ficha (T4.urg, no migrado todavía). */
export async function crearUrgencia(patientId: string, reason: string): Promise<void> {
  const { orgId } = useEstadoStaff()
  const { error } = await sb
    .from('er_visits')
    .insert({ organization_id: orgId.value || '', patient_id: patientId, arrived_at: new Date().toISOString(), chief_complaint: reason.trim() || null, status: 'espera' })
  if (error) throw new Error(error.message)
}

export interface DatosHospitalizacion {
  profId: string
  insurance: string
  reason: string
  room: string
  respName: string
  respDoc: string
  respPhone: string
  respRelation: string
}

/** Igual a la rama "hospitalizacion" (index.html:6427-6444 y :6375-6383). */
export async function crearHospitalizacion(patientId: string, d: DatosHospitalizacion): Promise<void> {
  const { orgId } = useEstadoStaff()
  const [rm, bd] = d.room.trim().split('/').map((s) => s.trim())
  const { error } = await sb.from('admissions').insert({
    organization_id: orgId.value || '',
    patient_id: patientId,
    professional_id: d.profId,
    admitted_at: new Date().toISOString(),
    status: 'activo',
    room: rm || null,
    bed: bd || null,
    reason: d.reason.trim() || null,
    diagnosis: d.reason.trim() || null,
    insurance: d.insurance.trim() || null,
    responsible_name: d.respName.trim(),
    responsible_document: d.respDoc.trim() || null,
    responsible_phone: d.respPhone.trim(),
    responsible_relation: d.respRelation.trim() || null,
  })
  if (error) throw new Error(error.message)
}

/** Igual a index.html:6360-6364 (T4.agendamiento.4): si la cita salió de una solicitud del portal, se cierra sola. */
export async function resolverSolicitudAgendada(solId: string, patientId: string): Promise<void> {
  await sb.from('patient_requests').update({ status: 'resuelto' }).eq('id', solId)
  await auditLogger.recordAudit('resolver_solicitud', 'patient_request', solId, patientId, 'Agendó la hora pedida por el paciente')
}
