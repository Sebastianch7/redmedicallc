import type { EstadoCita, TipoBloqueo } from './types'

/** Igual a index.html:1711-1725. El día de un paciente, de la reserva al alta. */
export const STATUS: Record<string, { label: string; corto: string; color: string }> = {
  agendada: { label: 'Por confirmar', corto: 'Por confirmar', color: '#8d948e' },
  confirmada: { label: 'Confirmó', corto: 'Confirmó', color: '#1c9e6f' },
  en_sala: { label: 'Llegó · en sala', corto: 'En sala', color: '#d63aa8' },
  en_atencion: { label: 'En atención', corto: 'Atendiendo', color: '#7c3aed' },
  atendida: { label: 'Ya se atendió', corto: 'Atendida', color: '#0f4d3d' },
  no_asistio: { label: 'No asistió', corto: 'No asistió', color: '#e5b53a' },
  anulada: { label: 'Anulada', corto: 'Anulada', color: '#b0413e' },
  // compatibilidad con datos viejos
  preparado: { label: 'Llegó · en sala', corto: 'En sala', color: '#d63aa8' },
  suspendida: { label: 'Anulada', corto: 'Anulada', color: '#b0413e' },
  cancelada: { label: 'Anulada', corto: 'Anulada', color: '#b0413e' },
}

export const ALLOWED_ST: EstadoCita[] = ['agendada', 'confirmada', 'en_sala', 'en_atencion', 'atendida', 'no_asistio', 'anulada']

/** Igual a `ST_SIGUIENTE` de index.html:1728-1736 — se usa recién en T4.agenda.3, se deja listo acá porque vive junto al resto de constantes de estado. */
export const ST_SIGUIENTE: Record<string, EstadoCita[]> = {
  agendada: ['confirmada', 'en_sala', 'no_asistio', 'anulada'],
  confirmada: ['en_sala', 'no_asistio', 'anulada'],
  en_sala: ['en_atencion', 'no_asistio', 'anulada'],
  en_atencion: ['atendida'],
  atendida: [],
  no_asistio: ['agendada'],
  anulada: [],
}

export const ST_SOLO_CLINICO: EstadoCita[] = ['en_atencion', 'atendida']

/** Igual a `BLOQ_TIPO` de index.html:1738-1739. */
export const BLOQ_TIPO: Record<TipoBloqueo, string> = {
  vacaciones: 'Vacaciones',
  feriado: 'Feriado',
  reunion: 'Reunión',
  licencia: 'Licencia médica',
  mantencion: 'Mantención del box',
  otro: 'Otro',
}

/** Igual a index.html:3057. */
export const DURATIONS = [15, 30, 45, 60, 90]

/** Igual a `DOW_NOMBRE` de index.html:1740 — domingo primero, como devuelve `Date#getDay()`/`dow` de `agenda_rango`. Distinto de `DOW` (lun-first, abreviado) de `fechaCalendario.ts`, que es para el encabezado de la grilla. */
export const DOW_NOMBRE = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

/** Igual a index.html:1693-1697 — geometría del grid, valores base antes de `computeGridRange()`. */
export const START_HOUR_BASE = 7
export const END_HOUR_BASE = 21
export const PX_PER_MIN = 30 / 15
export const TOP_PAD = 8
