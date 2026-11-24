import { sb } from '../../core/supabase'
import { useEstadoStaff } from '../../core/estado'
import { toISO } from '../agenda/fechaCalendario'
import { encCol, encLink, type Encuentro } from '@redmedica/domain-encuentro'
import type { Admission, AdmisionFicha, DatosImpresionEpicrisis, EpicrisisData, EstadoCirugia, FluidBalanceEntry, IngresoData, PatientAntecedente, Surgery, TipoAntecedente, TipoBalanceHidrico } from './types'

export interface FiltrosHospitalizados {
  mostrarDeAlta: boolean
  desde: string
  hasta: string
}

/** Igual al `select`/filtros de `loadHosp()` de index.html:8090-8097 (la búsqueda por texto y la paginación quedan en el composable, igual que el original). */
export async function cargarHospitalizados(filtros: FiltrosHospitalizados): Promise<Admission[]> {
  let q = sb.from('admissions').select('*, patients(name,birthdate,document), professionals(name)').order('admitted_at', { ascending: false })
  if (!filtros.mostrarDeAlta) q = q.eq('status', 'activo')
  if (filtros.desde) q = q.gte('admitted_at', filtros.desde + 'T00:00:00')
  if (filtros.hasta) q = q.lte('admitted_at', filtros.hasta + 'T23:59:59')
  const { data, error } = await q
  if (error) return []
  return (data as unknown as Admission[]) || []
}

/** Igual a `setAdmStatus()` de index.html:8133-8144 (el `confirm()` lo pide el composable/componente). */
export async function cambiarEstadoAdmision(id: string, status: 'activo' | 'alta'): Promise<void> {
  const payload = status === 'alta' ? { status: 'alta' as const, discharged_at: new Date().toISOString() } : { status: 'activo' as const, discharged_at: null }
  const { error } = await sb.from('admissions').update(payload).eq('id', id)
  if (error) throw new Error(error.message)
}

export interface DatosIngresoHospitalizacion {
  patientId: string
  professionalId: string | null
  room: string
  bed: string
  reason: string
  diagnosis: string
  fecha: string
  hora: string
}

/** Igual a `saveIngreso()` de index.html:8176-8198 (la creación del paciente nuevo la hace `usePacientes().agregarPaciente()`, igual que en Urgencia). */
export async function crearIngresoHospitalizacion(d: DatosIngresoHospitalizacion): Promise<void> {
  const { orgId } = useEstadoStaff()
  const admitted_at = toISO(d.fecha, d.hora || '00:00')
  const { error } = await sb.from('admissions').insert({
    organization_id: orgId.value || '',
    patient_id: d.patientId,
    professional_id: d.professionalId,
    room: d.room.trim() || null,
    bed: d.bed.trim() || null,
    reason: d.reason.trim() || null,
    diagnosis: d.diagnosis.trim() || null,
    admitted_at,
    status: 'activo',
  })
  if (error) throw new Error(error.message)
}

/** Igual al `select` de `openAdmFicha()` de index.html:8203. */
export async function cargarAdmision(id: string): Promise<AdmisionFicha | null> {
  const { data, error } = await sb.from('admissions').select('*, patients(name,birthdate,document,document_type,phone,allergies,medical_history)').eq('id', id).maybeSingle()
  if (error || !data) return null
  return data as unknown as AdmisionFicha
}

export interface DatosAdmision {
  professionalId: string | null
  room: string
  bed: string
  reason: string
  diagnosis: string
}

/** Igual a `saveAdmData()` de index.html:8697-8703. */
export async function guardarDatosAdmision(id: string, d: DatosAdmision): Promise<void> {
  const { error } = await sb
    .from('admissions')
    .update({ professional_id: d.professionalId, room: d.room.trim() || null, bed: d.bed.trim() || null, reason: d.reason.trim() || null, diagnosis: d.diagnosis.trim() || null })
    .eq('id', id)
  if (error) throw new Error(error.message)
}

/** Igual al fetch de `perfil-ant` en `loadAdmPerfil()` (index.html:8463-8466) — a nivel paciente, no de encuentro. */
export async function cargarAntecedentesResumen(patientId: string): Promise<PatientAntecedente[]> {
  const { data, error } = await sb.from('patient_antecedents').select('*').eq('patient_id', patientId).order('created_at', { ascending: false })
  if (error) return []
  return (data as unknown as PatientAntecedente[]) || []
}

/** Igual a `loadFluid()` de index.html:8648-8657 (sin el HTML armado acá). */
export async function cargarBalanceHidrico(enc: Encuentro): Promise<FluidBalanceEntry[]> {
  const { data, error } = await sb.from('fluid_balance').select('*').eq(encCol(enc), enc.id).order('measured_at', { ascending: false })
  if (error) return []
  return (data as unknown as FluidBalanceEntry[]) || []
}

export interface DatosBalanceHidrico {
  kind: TipoBalanceHidrico
  concept: string
  amountMl: number
}

/** Igual a `saveFluid()` de index.html:8660-8666 (el `numOrNull`/mensaje de "Poné la cantidad" queda a cargo del composable). */
export async function agregarBalanceHidrico(enc: Encuentro, d: DatosBalanceHidrico): Promise<void> {
  const { orgId } = useEstadoStaff()
  const { error } = await sb.from('fluid_balance').insert({
    organization_id: orgId.value || '',
    patient_id: enc.patientId,
    ...encLink(enc),
    kind: d.kind,
    concept: d.concept.trim() || null,
    amount_ml: d.amountMl,
  })
  if (error) throw new Error(error.message)
}

/** Igual a `delFluid()` de index.html:8668: `delete` directo, sin `confirm()` — a diferencia de `removeCatheter()` (soft-delete + confirmación), inconsistencia real del original que se preserva. */
export async function eliminarBalanceHidrico(id: string): Promise<void> {
  const { error } = await sb.from('fluid_balance').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/**
 * Igual al *contenido* de `saveIngreso(id)` de index.html:8679-8688 (examen
 * físico de ingreso). **No** al nombre — el original define `saveIngreso`
 * dos veces en el mismo `<script>` global (acá y en `openIngreso()`,
 * index.html:8176): la segunda declaración pisa a la primera por hoisting de
 * funciones, así que en producción el botón "Ingresar" del modal de alta
 * hospitalaria en realidad ejecuta ESTA lógica con el `MouseEvent` del click
 * como `id` — `sb...eq('id', event)` nunca matchea, y "Ingresar paciente"
 * queda roto (siempre "No se pudo guardar el ingreso"). Acá cada función
 * vive en su propio módulo/composable, así que la colisión no puede pasar;
 * ver el registro de decisiones en `SPRINT.md` (T4.hosp.3).
 */
export async function guardarIngresoMedico(admId: string, d: IngresoData): Promise<void> {
  const { error } = await sb
    .from('admissions')
    .update({ ingreso_data: d as unknown as Record<string, string>, reason: d.motivo || null, diagnosis: d.dx || null })
    .eq('id', admId)
  if (error) throw new Error(error.message)
}

/** Igual a `loadSurgeries()` de index.html:8534-8551 (sin el HTML armado acá). */
export async function cargarCirugias(enc: Encuentro): Promise<Surgery[]> {
  const { data, error } = await sb.from('surgeries').select('*, professionals(name)').eq(encCol(enc), enc.id).order('scheduled_at', { ascending: false })
  if (error) return []
  return (data as unknown as Surgery[]) || []
}

export async function cargarCirugia(id: string): Promise<Surgery | null> {
  const { data, error } = await sb.from('surgeries').select('*').eq('id', id).maybeSingle()
  if (error || !data) return null
  return data as unknown as Surgery
}

export interface DatosCirugia {
  procedure: string
  professionalId: string | null
  surgeon: string | null
  anesthesia: string
  fecha: string
  hora: string
  status: EstadoCirugia
  findings: string
  notes: string
}

/**
 * Igual a `saveSurgery()` de index.html:8581-8592 — `surgeon` es el nombre
 * del cirujano ya resuelto (texto denormalizado, como en el original con
 * `selectedOptions[0].text`), no el id: si el profesional cambia de nombre
 * después, esta cirugía sigue mostrando el nombre de cuando se guardó.
 */
export async function guardarCirugia(enc: Encuentro, surgId: string | null, d: DatosCirugia): Promise<void> {
  const { orgId } = useEstadoStaff()
  const payload = {
    organization_id: orgId.value || '',
    patient_id: enc.patientId,
    ...encLink(enc),
    professional_id: d.professionalId,
    procedure: d.procedure,
    surgeon: d.surgeon,
    anesthesia: d.anesthesia.trim() || null,
    scheduled_at: toISO(d.fecha, d.hora || '00:00'),
    status: d.status,
    findings: d.findings.trim() || null,
    notes: d.notes.trim() || null,
    performed_at: d.status === 'realizada' ? new Date().toISOString() : null,
  }
  const { error } = surgId ? await sb.from('surgeries').update(payload).eq('id', surgId) : await sb.from('surgeries').insert(payload)
  if (error) throw new Error(error.message)
}

/** Igual a `setSurgeryStatus()` de index.html:8594. */
export async function cambiarEstadoCirugia(id: string, status: EstadoCirugia): Promise<void> {
  const { error } = await sb
    .from('surgeries')
    .update({ status, performed_at: status === 'realizada' ? new Date().toISOString() : null })
    .eq('id', id)
  if (error) throw new Error(error.message)
}

/** Igual a `deleteSurgery()` de index.html:8596 (el `confirm()` lo pide el componente). */
export async function eliminarCirugia(id: string): Promise<void> {
  const { error } = await sb.from('surgeries').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/** Igual a `saveEpicrisis()` de index.html:8779-8787. */
export async function guardarEpicrisis(admId: string, d: EpicrisisData): Promise<void> {
  const { error } = await sb
    .from('admissions')
    .update({
      epicrisis_data: d as unknown as Record<string, string | null>,
      ...(d.medico_id ? { professional_id: d.medico_id } : {}),
      ...(d.fecha_alta ? { discharged_at: new Date(d.fecha_alta + 'T12:00:00').toISOString() } : {}),
    })
    .eq('id', admId)
  if (error) throw new Error(error.message)
}

/** Igual a `dischargeAdm()` de index.html:8790-8797 (el `confirm()` lo pide el composable/componente). */
export async function darDeAlta(admId: string, d: EpicrisisData): Promise<void> {
  const { error } = await sb
    .from('admissions')
    .update({ status: 'alta', discharged_at: new Date().toISOString(), epicrisis_data: d as unknown as Record<string, string | null> })
    .eq('id', admId)
  if (error) throw new Error(error.message)
}

/** Igual a `reopenAdm()` de index.html:8800-8804. */
export async function reactivarAdmision(admId: string): Promise<void> {
  const { error } = await sb.from('admissions').update({ status: 'activo', discharged_at: null }).eq('id', admId)
  if (error) throw new Error(error.message)
}

/**
 * Igual al `select` de `printEpicrisis()` (index.html:8746). Se vuelve a
 * pedir aparte (no se reusa la `AdmisionFicha` ya cargada) a propósito,
 * igual que el original: se llama justo después de `saveEpicrisis()`
 * (`saveEpicrisis(id).then(()=>printEpicrisis(id))`), así que imprime lo
 * recién guardado y no un estado local que podría haber quedado desactualizado.
 */
export async function cargarDatosImpresionEpicrisis(admId: string): Promise<DatosImpresionEpicrisis | null> {
  const { data, error } = await sb.from('admissions').select('*, patients(name,document,birthdate), professionals(name)').eq('id', admId).maybeSingle()
  if (error || !data) return null
  return data as unknown as DatosImpresionEpicrisis
}

/**
 * "Evolución médica → Antecedentes" (T4.hosp.1, pestaña que quedaba
 * pendiente) — igual a `addAntecedente()` de index.html:7740-7746.
 */
export async function agregarAntecedente(patientId: string, kind: TipoAntecedente, title: string, observations: string): Promise<void> {
  const { orgId } = useEstadoStaff()
  const { error } = await sb.from('patient_antecedents').insert({ organization_id: orgId.value || '', patient_id: patientId, kind, title: title || null, observations: observations || null })
  if (error) throw new Error(error.message)
}

/** Igual a `delAntecedente()` de index.html:7748 (sin el `confirm()`, lo pide el componente). */
export async function eliminarAntecedente(id: string): Promise<void> {
  const { error } = await sb.from('patient_antecedents').delete().eq('id', id)
  if (error) throw new Error(error.message)
}
