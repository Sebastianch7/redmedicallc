/**
 * Textos de "Mis solicitudes": qué pidió el paciente, en qué está y qué pasa ahora.
 * Puros, para poder probarlos sin la app.
 */

export interface Solicitud {
  id: string
  tipo: string
  estado: 'pendiente' | 'en_proceso' | 'resuelto' | 'rechazado' | string
  detalle?: string | null
  cuando: string
  medico?: string | null
  especialidad?: string | null
}

const TIPOS: Record<string, string> = {
  control: 'Control con tu médico',
  cita_seguimiento: 'Cita de seguimiento',
  refill: 'Renovación de receta',
  historial: 'Acceso a tu historial completo',
  informe: 'Informe médico',
  telemedicina: 'Teleconsulta',
  consulta_red: 'Consulta de la red',
}

export function nombreTipo(tipo: string): string {
  return TIPOS[tipo] || 'Solicitud'
}

/** Etiqueta y color (clases `.et2`) del estado. */
export function estadoSolicitud(estado: string): { texto: string; clase: '' | 'ok' | 'esp' | 'no' } {
  switch (estado) {
    case 'pendiente':
      return { texto: 'Esperando a la clínica', clase: 'esp' }
    case 'en_proceso':
      return { texto: 'En curso', clase: 'esp' }
    case 'resuelto':
      return { texto: 'Resuelta', clase: 'ok' }
    case 'rechazado':
      return { texto: 'No se pudo', clase: 'no' }
    default:
      return { texto: estado, clase: '' }
  }
}

export function esAbierta(s: Pick<Solicitud, 'estado'>): boolean {
  return s.estado === 'pendiente' || s.estado === 'en_proceso'
}

/** Qué pasa ahora con una solicitud abierta: lo que el paciente quiere saber después de "¿la vieron?". */
export function queSigue(s: Pick<Solicitud, 'tipo' | 'estado'>): string | null {
  if (!esAbierta(s)) return null
  switch (s.tipo) {
    case 'control':
    case 'cita_seguimiento':
    case 'refill':
      return 'La clínica te va a contactar para darte una hora.'
    case 'historial':
      return 'Cuando la clínica lo habilite, lo vas a ver en "Mi historia completa".'
    case 'informe':
      return 'Cuando esté listo, lo vas a encontrar en tus documentos.'
    case 'telemedicina':
      return 'La clínica está revisando la devolución de tu pago.'
    default:
      return 'La clínica todavía no la respondió.'
  }
}
