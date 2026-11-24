import { sb } from '../../core/supabase'
import { useEstadoStaff } from '../../core/estado'
import type { ConsentimientoDatos, Consultation, DocumentoPaciente, EpisodioCita, EpisodioConsulta, EpisodioHospitalizacionPac, EpisodioUrgenciaPac, ExamOrderResumen, ExamResultResumen, HistoriaPaciente, Paciente } from './types'

/** Igual al `select` de `openPatientDetail()`, index.html:4581. */
export async function cargarFichaPaciente(id: string): Promise<Paciente | null> {
  const { data, error } = await sb.from('patients').select('*').eq('id', id).maybeSingle()
  if (error || !data) return null
  return data as unknown as Paciente
}

export interface DatosFichaPaciente {
  name: string
  document: string | null
  document_type: string | null
  birthdate: string | null
  sex: string | null
  blood_type: string | null
  phone: string | null
  email: string | null
  address: string | null
  allergies: string | null
  medical_history: string | null
  notes: string | null
}

/** Igual a `saveFicha()` de index.html:4802-4816. */
export async function guardarFichaPaciente(id: string, d: DatosFichaPaciente): Promise<void> {
  const { error } = await sb.from('patients').update(d).eq('id', id)
  if (error) throw new Error(error.message)
}

/** Igual a `deletePatientFromFicha()` de index.html:4818-4824 (el `confirm()` lo pide el componente; si tiene citas asociadas, la FK real de Supabase rechaza el delete — T4.pac.7). */
export async function eliminarPaciente(id: string): Promise<void> {
  const { error } = await sb.from('patients').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/** Igual al `Promise.all` de `renderHistoria()`, index.html:4832-4836. */
export async function cargarHistoriaPaciente(patientId: string): Promise<HistoriaPaciente> {
  const [t, c, e, a] = await Promise.all([
    sb
      .from('appointments')
      .select('id,starts_at,status,reason,origen,is_telemedicine,created_at,arrived_at,attended_at,closed_at,cancelled_at,cancel_reason,professionals(name)')
      .eq('patient_id', patientId),
    sb.from('consultations').select('id,appointment_id,consulted_at,reason,diagnosis,professionals(name)').eq('patient_id', patientId),
    sb.from('er_visits').select('id,arrived_at,chief_complaint,diagnosis,professionals(name)').eq('patient_id', patientId),
    sb.from('admissions').select('id,admitted_at,reason,diagnosis,status,professionals(name)').eq('patient_id', patientId),
  ])
  return {
    citas: (t.data as unknown as EpisodioCita[]) || [],
    consultas: (c.data as unknown as EpisodioConsulta[]) || [],
    urgencias: (e.data as unknown as EpisodioUrgenciaPac[]) || [],
    hospitalizaciones: (a.data as unknown as EpisodioHospitalizacionPac[]) || [],
  }
}

/** Igual al `select` de `openPatientExams()`, index.html:4967-4970. */
export async function cargarExamenesYResultados(patientId: string): Promise<{ ordenes: ExamOrderResumen[]; resultados: ExamResultResumen[] }> {
  const [eo, er] = await Promise.all([
    sb.from('exam_orders').select('*, professionals(name)').eq('patient_id', patientId).order('created_at', { ascending: false }),
    sb.from('exam_results').select('*').eq('patient_id', patientId).order('performed_at', { ascending: false }),
  ])
  return { ordenes: (eo.data as unknown as ExamOrderResumen[]) || [], resultados: (er.data as unknown as ExamResultResumen[]) || [] }
}

/** Igual a `pintarConsentDatos()` de index.html:4723-4726 (el RPC `consentimiento_de`). */
export async function cargarConsentimientoDatos(patientId: string): Promise<ConsentimientoDatos | null> {
  const { data, error } = await sb.rpc('consentimiento_de', { p_patient: patientId })
  if (error || !data) return null
  return data as unknown as ConsentimientoDatos
}

export interface DatosConsentimientoPaciente {
  patientId: string
  version: string
  fecha: string
  medio: string
  firmante: string
  alcance: string
  parentesco: string | null
  documento: string | null
}

/** Igual a `consDatosGuardar()` de index.html:4785-4800 (el RPC `registrar_consentimiento_paciente`). */
export async function registrarConsentimientoPaciente(d: DatosConsentimientoPaciente): Promise<{ ok: boolean; error?: string; enlazadoAlPortal?: boolean }> {
  const { data, error } = await sb.rpc('registrar_consentimiento_paciente', {
    p_patient: d.patientId,
    p_version: d.version,
    p_fecha: d.fecha,
    p_medio: d.medio,
    p_firmante: d.firmante,
    p_alcance: d.alcance,
    p_parentesco: d.parentesco ?? undefined,
    p_documento: d.documento ?? undefined,
  })
  if (error) return { ok: false, error: error.message }
  const r = data as unknown as { ok?: boolean; error?: string; enlazado_al_portal?: boolean } | null
  if (r && r.ok === false) return { ok: false, error: r.error }
  return { ok: true, enlazadoAlPortal: !!r?.enlazado_al_portal }
}

/** Igual a `saveMedAntecedentes()` de index.html:5007-5017. */
export async function guardarAntecedentesMedicos(patientId: string, medicalHistory: string | null, allergies: string | null): Promise<void> {
  const { error } = await sb.from('patients').update({ medical_history: medicalHistory, allergies }).eq('id', patientId)
  if (error) throw new Error(error.message)
}

/* ============================================================
   CONSULTA — "editor de consulta" (T4.pac.5), igual a
   `openConsultation()`/`saveConsultation()`/`deleteConsultation()` de
   index.html:4855-5030 y alrededores.
   ============================================================ */
export async function cargarConsulta(id: string): Promise<Consultation | null> {
  const { data, error } = await sb.from('consultations').select('*').eq('id', id).maybeSingle()
  if (error || !data) return null
  return data as unknown as Consultation
}

/** Igual al `select` de `sideHtml` en `openConsultation()`, index.html:4862-4863 (excluye la consulta que se está editando). */
export async function cargarConsultasPrevias(patientId: string, excludeId: string | null): Promise<EpisodioConsulta[]> {
  const { data, error } = await sb.from('consultations').select('id,consulted_at,reason,diagnosis,professionals(name)').eq('patient_id', patientId).order('consulted_at', { ascending: false })
  if (error) return []
  const rows = (data as unknown as EpisodioConsulta[]) || []
  return excludeId ? rows.filter((r) => r.id !== excludeId) : rows
}

export interface DatosConsulta {
  professionalId: string | null
  consultedAt: string
  reason: string
  anamnesis: string
  weightKg: number | null
  heightCm: number | null
  bloodPressure: string
  heartRate: number | null
  temperatureC: number | null
  physicalExam: string
  diagnosis: string
  indications: string
}

/** Igual a `saveConsultation()` de index.html:5026-5044 (sin el prellenado desde una cita agendada — `opts.finalize`/`apptId` — que pertenece a T4.agenda, no a la ficha del paciente). */
export async function guardarConsulta(id: string | null, patientId: string, d: DatosConsulta): Promise<Consultation> {
  const { orgId } = useEstadoStaff()
  const payload = {
    organization_id: orgId.value || '',
    patient_id: patientId,
    professional_id: d.professionalId,
    consulted_at: d.consultedAt,
    reason: d.reason.trim() || null,
    anamnesis: d.anamnesis.trim() || null,
    weight_kg: d.weightKg,
    height_cm: d.heightCm,
    blood_pressure: d.bloodPressure.trim() || null,
    heart_rate: d.heartRate,
    temperature_c: d.temperatureC,
    physical_exam: d.physicalExam.trim() || null,
    diagnosis: d.diagnosis.trim() || null,
    indications: d.indications.trim() || null,
  }
  const { data, error } = id ? await sb.from('consultations').update(payload).eq('id', id).select().maybeSingle() : await sb.from('consultations').insert(payload).select().maybeSingle()
  if (error || !data) throw new Error(error?.message || 'No se pudo guardar')
  return data as unknown as Consultation
}

/** Igual a la rama `opts.finalize` de `saveConsultation()` (index.html:5004-5005). */
export async function marcarCitaAtendida(apptId: string): Promise<void> {
  const { error } = await sb.from('appointments').update({ status: 'atendida' }).eq('id', apptId)
  if (error) throw new Error('La consulta se guardó, pero no se pudo cerrar la cita: ' + error.message)
}

/** Igual a `deleteConsultation()` (referenciada en el `modal-foot` de `openConsultation()`, index.html:4943). */
export async function eliminarConsulta(id: string): Promise<void> {
  const { error } = await sb.from('consultations').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/* ============================================================
   DOCUMENTOS — Storage bucket `documentos` (T4.pac.2), igual a
   `loadPatientDocs()`/`uploadPatientDoc()`/`openPatientDoc()`/
   `deletePatientDoc()` de index.html:4628-4675.
   ============================================================ */
export async function listarDocumentos(orgId: string, patientId: string): Promise<DocumentoPaciente[]> {
  const path = `${orgId}/${patientId}`
  const { data, error } = await sb.storage.from('documentos').list(path, { limit: 200, sortBy: { column: 'created_at', order: 'desc' } })
  if (error) return []
  return (data || [])
    .filter((f) => f.id)
    .map((f) => ({ name: f.name.replace(/^\d+_/, ''), path: `${path}/${f.name}`, created_at: f.created_at || '', sizeKb: f.metadata?.size != null ? Math.round(f.metadata.size / 1024) : null }))
}

/** Igual a `uploadPatientDoc()` de index.html:4648-4660 (el límite de 25 MB lo valida el componente). */
export async function subirDocumento(orgId: string, patientId: string, file: File): Promise<void> {
  const safe = file.name.replace(/[^\w.-]+/g, '_')
  const path = `${orgId}/${patientId}/${Date.now()}_${safe}`
  const { error } = await sb.storage.from('documentos').upload(path, file, { upsert: false, contentType: file.type || undefined })
  if (error) throw new Error(error.message)
}

/** Igual a `openPatientDoc()` de index.html:4662-4666. */
export async function urlFirmadaDocumento(path: string): Promise<string | null> {
  const { data, error } = await sb.storage.from('documentos').createSignedUrl(path, 3600)
  if (error || !data) return null
  return data.signedUrl
}

/** Igual a `deletePatientDoc()` de index.html:4669-4674 (el `confirm()` lo pide el componente). */
export async function eliminarDocumento(path: string): Promise<void> {
  const { error } = await sb.storage.from('documentos').remove([path])
  if (error) throw new Error(error.message)
}

/**
 * Igual a `exportPatientFHIR()` de index.html:2041-2067 (T4.pac.3): un
 * `Bundle` FHIR mínimo con el `Patient` y, por cada consulta, un
 * `Encounter` (+ `Condition` si tiene diagnóstico). Devuelve el objeto
 * armado; la descarga del archivo la hace el composable (necesita `Blob`/
 * `URL.createObjectURL`, de navegador).
 */
export async function armarBundleFHIR(patientId: string): Promise<{ nombreArchivo: string; bundle: Record<string, unknown> } | null> {
  const { data: p } = await sb.from('patients').select('*').eq('id', patientId).single()
  if (!p) return null
  const { data: cons } = await sb.from('consultations').select('*').eq('patient_id', patientId).order('consulted_at')
  const paciente = p as unknown as Paciente
  const entry: unknown[] = [
    {
      resource: {
        resourceType: 'Patient',
        id: paciente.id,
        identifier: paciente.document ? [{ system: 'https://cedula.ve', value: paciente.document }] : [],
        name: [{ text: paciente.name }],
        telecom: [paciente.phone ? { system: 'phone', value: paciente.phone } : null, paciente.email ? { system: 'email', value: paciente.email } : null].filter(Boolean),
        gender: paciente.sex === 'M' ? 'male' : paciente.sex === 'F' ? 'female' : 'unknown',
        birthDate: paciente.birthdate || undefined,
        address: paciente.address ? [{ text: paciente.address }] : [],
      },
    },
  ]
  ;((cons as unknown as Consultation[]) || []).forEach((c) => {
    entry.push({ resource: { resourceType: 'Encounter', id: c.id, status: 'finished', class: { code: 'AMB', display: 'ambulatorio' }, subject: { reference: 'Patient/' + paciente.id }, period: { start: c.consulted_at }, reasonCode: c.reason ? [{ text: c.reason }] : [] } })
    if (c.diagnosis) entry.push({ resource: { resourceType: 'Condition', subject: { reference: 'Patient/' + paciente.id }, encounter: { reference: 'Encounter/' + c.id }, code: { text: c.diagnosis }, recordedDate: c.consulted_at } })
  })
  const bundle = { resourceType: 'Bundle', type: 'collection', timestamp: new Date().toISOString(), entry }
  return { nombreArchivo: `fhir_${(paciente.name || 'paciente').replace(/[^\w]+/g, '_')}.json`, bundle }
}
