import { sb } from '../../core/supabase'
import { useEstadoStaff } from '../../core/estado'
import { tienePermiso } from '../../core/roleAccess'
import type { PacienteBusqueda } from '../agendamiento/types'
import type { AntecedentesControl, ControlExamenRaw, EstadoSolicitud, PatientMessageRaw, PatientRequestRaw } from './types'

/**
 * Igual a `ctrlMyPatientIds()` de index.html:5877-5890 — `null` = ve todos
 * (admin/secretaria/caja), array = solo esos pacientes (médico y el resto
 * de roles clínicos, acotado a los que el profesional atendió).
 */
export async function obtenerPacientesDelMedico(profId: string | null): Promise<string[] | null> {
  if (tienePermiso('control_todos')) return null
  if (!profId) return []
  const ids = new Set<string>()
  const [c, e, a] = await Promise.all([
    sb.from('consultations').select('patient_id').eq('professional_id', profId),
    sb.from('er_visits').select('patient_id').eq('professional_id', profId),
    sb.from('admissions').select('patient_id').eq('professional_id', profId),
  ])
  ;(c.data || []).forEach((r) => r.patient_id && ids.add(r.patient_id))
  ;(e.data || []).forEach((r) => r.patient_id && ids.add(r.patient_id))
  ;(a.data || []).forEach((r) => r.patient_id && ids.add(r.patient_id))
  return [...ids]
}

export interface DatosControl {
  msgs: PatientMessageRaw[]
  sols: PatientRequestRaw[]
  ctrls: ControlExamenRaw[]
}

/** Igual al `Promise.all` de `loadControlMedico()`, index.html:5916-5926. */
export async function cargarControl(scope: string[] | null): Promise<DatosControl> {
  if (scope !== null && !scope.length) return { msgs: [], sols: [], ctrls: [] }
  let qm = sb.from('patient_messages').select('*, patients(name,document), exam_results(name)').order('created_at', { ascending: false })
  let qs = sb.from('patient_requests').select('*, patients(name,document), professionals(name)').order('created_at', { ascending: false })
  let qc = sb.from('control_examenes').select('*, professionals(name)').order('created_at', { ascending: false })
  if (scope !== null) {
    qm = qm.in('patient_id', scope)
    qs = qs.in('patient_id', scope)
    qc = qc.in('patient_id', scope)
  }
  const [m, s, c] = await Promise.all([qm, qs, qc])
  return { msgs: (m.data as unknown as PatientMessageRaw[]) || [], sols: (s.data as unknown as PatientRequestRaw[]) || [], ctrls: (c.data as unknown as ControlExamenRaw[]) || [] }
}

/** Igual al `q` de `refreshControlBadge()`, index.html:5895-5902. */
export async function contarMensajesNoLeidos(scope: string[] | null): Promise<number> {
  if (scope !== null && !scope.length) return 0
  let q = sb.from('patient_messages').select('id', { count: 'exact', head: true }).eq('sender', 'paciente').eq('read', false)
  if (scope !== null) q = q.in('patient_id', scope)
  const { count } = await q
  return count || 0
}

/** Igual al `update` de `openConversacion()`, index.html:6010. */
export async function marcarMensajesLeidos(pid: string): Promise<void> {
  await sb.from('patient_messages').update({ read: true }).eq('patient_id', pid).eq('sender', 'paciente').eq('read', false)
}

/**
 * Igual a `responderControl()` de index.html:6078-6095 — si quien responde
 * no tiene profesional asociado (ej. secretaría), usa el del último mensaje
 * de esta conversación, para que la respuesta no quede sin médico.
 */
// `read` en un mensaje del médico es "el paciente ya lo leyó": va en false (el original mandaba true, y al
// paciente nunca le aparecía el punto del Chat). La base lo fuerza igual (`_respaldo_realtime_paciente/APPLY_3`).
export async function enviarRespuesta(pid: string, texto: string, profId: string | null): Promise<{ ok: boolean; error?: string }> {
  const { orgId } = useEstadoStaff()
  let profRespuesta = profId
  if (!profRespuesta) {
    const { data: previo } = await sb.from('patient_messages').select('professional_id').eq('patient_id', pid).not('professional_id', 'is', null).order('created_at', { ascending: false }).limit(1)
    if (previo && previo.length) profRespuesta = previo[0].professional_id
  }
  const { error } = await sb.from('patient_messages').insert({ patient_id: pid, organization_id: orgId.value || '', professional_id: profRespuesta, sender: 'medico', body: texto, read: false })
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}

/** Igual a `cerrarControlMedico()` de index.html:6068-6076 (el `confirm()` lo pide el composable/componente). */
export async function cerrarControlExamen(id: string): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await sb.rpc('control_cerrar', { p_control: id })
  if (error) return { ok: false, error: error.message }
  const r = data as unknown as { ok?: boolean; error?: string } | null
  if (r && !r.ok) return { ok: false, error: r.error }
  return { ok: true }
}

/** Igual a `setSolStatus()` de index.html:5991-6001 — el caso `historial` también gatea el acceso del paciente a su historia en el portal. */
export async function cambiarEstadoSolicitud(sol: PatientRequestRaw, status: EstadoSolicitud): Promise<void> {
  await sb.from('patient_requests').update({ status }).eq('id', sol.id)
  if (sol.kind === 'historial' && sol.patient_id) {
    if (status === 'resuelto') await sb.from('patients').update({ portal_history_access: true }).eq('id', sol.patient_id)
    else if (status === 'rechazado') await sb.from('patients').update({ portal_history_access: false }).eq('id', sol.patient_id)
  }
}

/** Igual al `select` de `loadCtrlAntecedentes()`, index.html:6098-6127. */
export async function cargarAntecedentesControl(pid: string): Promise<AntecedentesControl | null> {
  const { data: p } = await sb.from('patients').select('*').eq('id', pid).maybeSingle()
  if (!p) return null
  const [cons, ers, adms, ants] = await Promise.all([
    sb.from('consultations').select('consulted_at,diagnosis,reason,professionals(name,specialty)').eq('patient_id', pid).order('consulted_at', { ascending: false }).limit(4),
    sb.from('er_visits').select('arrived_at,diagnosis,chief_complaint,professionals(name)').eq('patient_id', pid).order('arrived_at', { ascending: false }).limit(3),
    sb.from('admissions').select('admitted_at,diagnosis,reason,professionals(name)').eq('patient_id', pid).order('admitted_at', { ascending: false }).limit(3),
    sb.from('patient_antecedents').select('*').eq('patient_id', pid).limit(10),
  ])
  const consData = (cons.data as unknown as Array<{ consulted_at: string; diagnosis: string | null; reason: string | null; professionals: { name: string; specialty: string | null } | null }>) || []
  const ersData = (ers.data as unknown as Array<{ arrived_at: string; diagnosis: string | null; chief_complaint: string | null; professionals: { name: string } | null }>) || []
  const admsData = (adms.data as unknown as Array<{ admitted_at: string; diagnosis: string | null; reason: string | null; professionals: { name: string } | null }>) || []
  const lastC = consData[0]
  const visitas = [
    ...consData.map((c) => ({ tipo: 'Consulta' as const, fecha: c.consulted_at, dx: c.diagnosis, profesional: c.professionals?.name || null })),
    ...ersData.map((e) => ({ tipo: 'Urgencia' as const, fecha: e.arrived_at, dx: e.diagnosis, profesional: e.professionals?.name || null })),
    ...admsData.map((a) => ({ tipo: 'Hospitalización' as const, fecha: a.admitted_at, dx: a.diagnosis, profesional: a.professionals?.name || null })),
  ].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
  return {
    paciente: { name: p.name, document: p.document, birthdate: p.birthdate, sex: p.sex, phone: p.phone, insurance: p.insurance, allergies: p.allergies, blood_type: p.blood_type, medical_history: p.medical_history },
    antecedentes: ((ants.data as unknown as Array<{ title: string | null; kind: string | null; observations: string | null }>) || []).map((a) => ({ title: a.title, kind: a.kind, observations: a.observations })),
    ultimaConsulta: lastC ? { consulted_at: lastC.consulted_at, diagnosis: lastC.diagnosis, reason: lastC.reason, profesional: lastC.professionals?.name || null } : null,
    visitas: visitas.slice(0, 6),
  }
}

/**
 * Para "Agendar hora con el médico" (T4.control.3) — igual al lookup de
 * `agAgendar()` cuando el paciente no está en `state.patients`
 * (index.html:6273-6276). Trae al paciente al flujo de agendamiento; el
 * prellenado de médico/motivo y la auto-resolución de la solicitud al
 * guardar viven en `useControl().agendarDesdeSolicitud()`/
 * `useAgendamiento().abrirIngresoExistente()` (T4.agendamiento.4).
 */
export async function buscarPacienteParaAgendar(patientId: string): Promise<PacienteBusqueda | null> {
  const { data } = await sb.from('patients').select('id,name,document,phone').eq('id', patientId).maybeSingle()
  return (data as unknown as PacienteBusqueda) || null
}

/** Nombre del paciente para el aviso de mensaje nuevo (null si no se puede leer). */
export async function nombrePaciente(pid: string): Promise<string | null> {
  const { data } = await sb.from('patients').select('name').eq('id', pid).maybeSingle()
  return (data as { name?: string } | null)?.name || null
}
