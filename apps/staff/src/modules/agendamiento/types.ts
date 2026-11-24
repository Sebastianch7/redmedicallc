import type { EstadoCita } from '../agenda/types'

export type ServicioIngreso = 'consulta' | 'urgencia' | 'hospitalizacion'

/** Resultado de `agSearch()` — igual a index.html:6257 (select acotado, no la ficha completa). */
export interface PacienteBusqueda {
  id: string
  name: string
  document: string | null
  phone: string | null
}

/**
 * Una cita del día para "Recepción — hoy" — igual al `select` de
 * `cargarRecepHoy()` (index.html:6157-6159). Distinto de `Cita` de
 * `modules/agenda`: acá además hace falta `document`/`phone` del paciente
 * para el botón de WhatsApp, y no hace falta `notes`/`room`.
 */
export interface CitaRecepDia {
  id: string
  starts_at: string
  ends_at: string
  status: EstadoCita
  reason: string | null
  arrived_at: string | null
  attended_at: string | null
  is_telemedicine: boolean
  sobrecupo: boolean
  cancel_reason: string | null
  patient_id: string | null
  professional_id: string | null
  patients: { name: string; document: string | null; phone: string | null } | null
  professionals: { name: string } | null
}
