import { sb } from '../../core/supabase'
import { tienePermiso } from '../../core/roleAccess'
import { useEstadoStaff } from '../../core/estado'
import type { Bloqueo, Cita, Hueco, SalaItem, TipoBloqueo, TramoHorario } from './types'

/** Igual a `loadAppointments()` de index.html:2483-2495 (sin `loadAgendaContexto`, que va aparte en `cargarContexto`). */
export async function cargarCitas(desde: Date, hasta: Date): Promise<Cita[]> {
  const { myProfId } = useEstadoStaff()
  let q = sb
    .from('appointments')
    .select(
      'id,starts_at,ends_at,reason,status,room,notes,professional_id,patient_id,is_telemedicine,arrived_at,attended_at,cancel_reason,sobrecupo,sobrecupo_motivo,prevision,tarifa,tarifa_moneda,professionals(name,color),patients(name)'
    )
    .gte('starts_at', desde.toISOString())
    .lt('starts_at', hasta.toISOString())
  // Sin "Agenda: ver la de todos los profesionales", cada profesional ve solo la SUYA (antes: rol médico).
  if (!tienePermiso('agenda_todos') && myProfId.value) {
    q = q.eq('professional_id', myProfId.value)
  }
  const { data, error } = await q.order('starts_at')
  if (error) throw new Error(error.message)
  return (data as unknown as Cita[]) || []
}

interface AgendaRangoResp {
  ok?: boolean
  horarios?: TramoHorario[]
  bloqueos?: Array<Omit<Bloqueo, 'd1' | 'd2'>>
  sala?: SalaItem[]
}

/** Igual a `loadAgendaContexto()` de index.html:2499-2508 — horario/bloqueos/sala de espera. */
export async function cargarContexto(desde: string, hasta: string): Promise<{ horarios: TramoHorario[]; bloqueos: Bloqueo[]; sala: SalaItem[] }> {
  const { data, error } = await sb.rpc('agenda_rango', { p_desde: desde, p_hasta: hasta })
  const d = data as unknown as AgendaRangoResp | null
  if (error || !d || d.ok === false) return { horarios: [], bloqueos: [], sala: [] }
  return {
    horarios: d.horarios || [],
    bloqueos: (d.bloqueos || []).map((b) => ({ ...b, d1: new Date(b.desde), d2: new Date(b.hasta) })),
    sala: d.sala || [],
  }
}

/**
 * El horario choca con otra cita del mismo profesional: lo impide la base
 * (`appointments_sin_doble_reserva`, supabase/_respaldo_api_terceros) salvo
 * que la cita sea sobrecupo. Quien llama decide si reintenta como sobrecupo.
 */
export class HorarioOcupadoError extends Error {
  constructor() {
    super('Ese horario ya está ocupado para este profesional.')
    this.name = 'HorarioOcupadoError'
  }
}

function errorDeCita(error: { code?: string; message?: string }, prefijo: string): Error {
  if (error.code === '23P01') return new HorarioOcupadoError()
  return new Error(/bloquead/i.test(error.message || '') ? error.message || '' : prefijo + error.message)
}

/** Igual a la rama de creación de `saveAppointment()` (index.html:3490-3534, sin editar): crea el paciente inline si hace falta y la cita. */
export async function crearCita(payload: {
  professional_id: string
  patient_id: string | null
  starts_at: string
  ends_at: string
  reason: string | null
  room: string | null
  notes: string | null
  is_telemedicine: boolean
  sobrecupo?: boolean
  sobrecupo_motivo?: string | null
}): Promise<void> {
  const { orgId } = useEstadoStaff()
  const { error } = await sb.from('appointments').insert({ organization_id: orgId.value || '', status: 'agendada', ...payload })
  if (error) throw errorDeCita(error, 'No se pudo guardar: ')
}

/** Igual a la rama de edición de `saveAppointment()` — el estado NO se toca acá, se cambia con los botones de T4.agenda.3. */
export async function guardarCita(
  id: string,
  payload: {
    professional_id: string
    patient_id: string | null
    starts_at: string
    ends_at: string
    reason: string | null
    room: string | null
    notes: string | null
    is_telemedicine: boolean
    sobrecupo?: boolean
    sobrecupo_motivo?: string | null
  }
): Promise<void> {
  const { error } = await sb.from('appointments').update(payload).eq('id', id)
  if (error) throw errorDeCita(error, 'No se pudo guardar: ')
}

/** Igual a `deleteAppointment()` de index.html:3536-3541. */
export async function eliminarCita(id: string): Promise<void> {
  const { error } = await sb.from('appointments').delete().eq('id', id)
  if (error) throw new Error('No se pudo eliminar')
}

export interface RespuestaMoverCita {
  ok?: boolean
  error?: string
  requiere_sobrecupo?: boolean
  sobrecupo?: boolean
  aviso?: string
}

/** Igual a la llamada RPC de `moverCita()` (index.html:2863-2866) — el resto de esa función (reintento con motivo, toast, recarga) es lógica de UI y vive en `composables/useDragCita.ts`. */
export async function moverCitaRpc(
  apptId: string,
  desde: string,
  hasta: string,
  profId: string | null,
  sobrecupo: boolean,
  motivo: string | null
): Promise<RespuestaMoverCita> {
  const { data, error } = await sb.rpc('agenda_mover', {
    p_appt: apptId,
    p_desde: desde,
    p_hasta: hasta,
    p_professional: profId || undefined,
    p_sobrecupo: !!sobrecupo,
    p_motivo: motivo || undefined,
  })
  if (error) return { ok: false, error: 'No se pudo mover: ' + error.message }
  return (data as unknown as RespuestaMoverCita) || { ok: false, error: 'Respuesta vacía' }
}

export interface RespuestaEstado {
  ok?: boolean
  error?: string
}

/**
 * Igual a la llamada RPC de `cambiarEstado()` (index.html:3185-3198). La
 * "exclusividad clínica de en_atención" (un profesional no puede tener dos
 * citas en atención a la vez) no se valida acá ni en ningún otro lado del
 * cliente original — la aplica el propio RPC, y si la viola, `data.ok===false`
 * con el motivo en `data.error`, que ya se muestra tal cual.
 */
export async function cambiarEstadoRpc(apptId: string, estado: string, motivo: string | null): Promise<RespuestaEstado> {
  const { data, error } = await sb.rpc('agenda_estado', { p_appt: apptId, p_estado: estado, p_motivo: motivo || undefined })
  if (error) return { ok: false, error: 'No se pudo: ' + error.message }
  return (data as unknown as RespuestaEstado) || { ok: false, error: 'Respuesta vacía' }
}

/** Igual al `$('rc-app').onclick` de `recordarCita()` (index.html:3544-3552): el único de los tres canales que deja constancia. */
export async function enviarAvisoRecordatorio(patientId: string, appointmentId: string, texto: string): Promise<void> {
  const { orgId, user } = useEstadoStaff()
  const { error } = await sb.from('avisos_paciente').insert({
    organization_id: orgId.value || '',
    patient_id: patientId,
    appointment_id: appointmentId,
    tipo: 'recordatorio',
    texto,
    canal: 'app',
    enviado_por: user.value?.id || null,
  })
  if (error) throw new Error('No se pudo enviar: ' + error.message)
}

interface RespuestaHuecos {
  ok?: boolean
  error?: string
  huecos?: Hueco[]
  sin_horario?: string[]
}

/** Igual a la llamada RPC de `buscarHuecos()` (index.html:3235-3243). */
export async function buscarHuecos(profesionalId: string | null, desde: string | null): Promise<{ huecos: Hueco[]; sinHorario: string[] } | { error: string }> {
  const { data, error } = await sb.rpc('agenda_huecos', { p_professional: profesionalId || undefined, p_desde: desde || undefined, p_cuantos: 15 })
  if (error) return { error: error.message }
  const d = data as unknown as RespuestaHuecos
  if (d && d.ok === false) return { error: d.error || 'No se pudo buscar.' }
  return { huecos: d?.huecos || [], sinHorario: d?.sin_horario || [] }
}

/** Igual al `insert` de `tomarHueco()` (index.html:3285-3287) — a diferencia de `crearCita()`, acá no hay room/notes/is_telemedicine: el hueco se agenda tal cual, sin abrir el formulario completo. */
export async function tomarHueco(payload: { professional_id: string; patient_id: string | null; starts_at: string; ends_at: string; reason: string | null }): Promise<void> {
  const { orgId } = useEstadoStaff()
  const { error } = await sb.from('appointments').insert({ organization_id: orgId.value || '', status: 'agendada', ...payload })
  if (error) throw errorDeCita(error, 'No se pudo agendar: ')
}

interface RespuestaOk {
  ok?: boolean
  error?: string
  aviso?: string
}

/** Igual a la llamada RPC de `guardarHorario()` (index.html:3369-3381). */
export async function guardarHorario(profesionalId: string, tramos: Array<{ dow: number; desde: string; hasta: string; box: string }>): Promise<RespuestaOk> {
  const { data, error } = await sb.rpc('agenda_horario_guardar', { p_professional: profesionalId, p_tramos: tramos })
  if (error) return { ok: false, error: 'No se pudo guardar: ' + error.message }
  return (data as unknown as RespuestaOk) || { ok: true }
}

/** Igual a la llamada RPC de `agregarBloqueo()` (index.html:3387-3397). */
export async function agregarBloqueo(payload: { professionalId: string | null; desde: string; hasta: string; tipo: TipoBloqueo | string; motivo: string | null }): Promise<RespuestaOk> {
  const { data, error } = await sb.rpc('agenda_bloquear', {
    // El RPC real acepta `p_professional=null` para bloquear toda la clínica
    // (index.html:3391); el tipo generado lo marca `string` no-nulo porque la
    // introspección no refleja el DEFAULT/NULL de la función — mismo caso ya
    // documentado en `apps/portal/src/modules/inicio/composables/useInicio.ts`.
    p_professional: payload.professionalId as unknown as string,
    p_desde: payload.desde,
    p_hasta: payload.hasta,
    p_tipo: payload.tipo,
    p_motivo: payload.motivo || undefined,
  })
  if (error) return { ok: false, error: 'No se pudo: ' + error.message }
  return (data as unknown as RespuestaOk) || { ok: true }
}

/** Igual a la llamada RPC de `quitarBloqueo()` (index.html:3403-3409). */
export async function quitarBloqueo(id: string): Promise<RespuestaOk> {
  const { data, error } = await sb.rpc('agenda_desbloquear', { p_id: id })
  if (error) return { ok: false, error: 'No se pudo: ' + error.message }
  return (data as unknown as RespuestaOk) || { ok: true }
}

/** La tarifa de la consulta según la previsión — la misma regla que ve el paciente en la app (`tarifa_consulta`). */
export async function tarifaConsulta(professionalId: string, prevision: string | null): Promise<{ prevision: string; precio: number | null; moneda: string; convenio: boolean; sin_tarifa?: boolean } | null> {
  const { data, error } = await sb.rpc('tarifa_consulta', { p_professional: professionalId, p_prevision: prevision || undefined })
  if (error || !data) return null
  return data as { prevision: string; precio: number | null; moneda: string; convenio: boolean; sin_tarifa?: boolean }
}

/** Previsiones del país de la clínica (más Particular). */
export async function previsionesClinica(pais: string): Promise<Array<{ codigo: string; nombre: string }>> {
  const { data } = await sb.from('previsiones').select('codigo,nombre,country_code,orden').or(`country_code.is.null,country_code.eq.${pais}`).order('orden')
  return ((data as Array<{ codigo: string; nombre: string }>) || []).map((x) => ({ codigo: x.codigo, nombre: x.nombre }))
}
