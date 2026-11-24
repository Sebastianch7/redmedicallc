export type EstadoCita =
  | 'agendada'
  | 'confirmada'
  | 'en_sala'
  | 'en_atencion'
  | 'atendida'
  | 'no_asistio'
  | 'anulada'
  // compatibilidad con datos viejos — igual a index.html:1722-1723
  | 'preparado'
  | 'suspendida'
  | 'cancelada'

export interface Cita {
  id: string
  starts_at: string
  ends_at: string
  reason: string | null
  status: EstadoCita
  room: string | null
  notes: string | null
  professional_id: string
  patient_id: string | null
  is_telemedicine: boolean
  arrived_at: string | null
  attended_at: string | null
  cancel_reason: string | null
  sobrecupo: boolean
  sobrecupo_motivo: string | null
  /** Previsión con la que se agendó y la tarifa que quedó (`tarifa_consulta`). */
  prevision?: string | null
  tarifa?: number | null
  tarifa_moneda?: string | null
  professionals: { name: string; color: string | null } | null
  patients: { name: string } | null
}

/** Igual a `state.horarios` (filas de `agenda_rango`, index.html:2504). */
export interface TramoHorario {
  professional_id: string
  dow: number
  desde: string
  hasta: string
  box: string | null
}

export type TipoBloqueo = 'vacaciones' | 'feriado' | 'reunion' | 'licencia' | 'mantencion' | 'otro'

/** Igual a `state.bloqueos` (index.html:2505), con `d1`/`d2` ya parseados. */
export interface Bloqueo {
  id: string
  professional_id: string | null
  tipo: TipoBloqueo | string
  motivo: string | null
  desde: string
  hasta: string
  d1: Date
  d2: Date
}

/** Igual a `state.sala` (index.html:2506). */
export interface SalaItem {
  paciente: string | null
  profesional: string | null
  hora: string | null
  llego: string | null
  espera_min: number | null
  estado: EstadoCita
  esperando_ahora?: boolean
}

/** Un hueco libre real, tal como lo devuelve `agenda_huecos` (index.html:3238-3245). */
export interface Hueco {
  professional_id: string
  desde: string
  hasta: string
  profesional: string
  box: string | null
}
