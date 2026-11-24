export type ControlTab = 'msg' | 'sol'

export type TipoSolicitud = 'cita_seguimiento' | 'informe' | 'refill' | 'telemedicina' | 'historial' | 'control'
export type EstadoSolicitud = 'pendiente' | 'en_proceso' | 'resuelto' | 'rechazado'

/** Igual a `patient_messages` — usado en la pestaña "Mensajes". */
export interface PatientMessageRaw {
  id: string
  patient_id: string
  sender: string
  body: string
  read: boolean
  created_at: string
  alcance: string | null
  professional_id: string | null
  patients: { name: string; document: string | null } | null
  exam_results: { name: string } | null
}

/** Igual a `patient_requests` — usado en la pestaña "Solicitudes". */
export interface PatientRequestRaw {
  id: string
  patient_id: string | null
  professional_id: string | null
  kind: string
  status: string
  detail: string | null
  created_at: string
  patients: { name: string; document: string | null } | null
  professionals: { name: string } | null
}

/** Igual a `control_examenes` — el control de exámenes abierto que habilita el chat. */
export interface ControlExamenRaw {
  id: string
  patient_id: string
  estado: string
  professional_id?: string | null
  professionals: { name: string } | null
}

export interface Conversacion {
  pid: string
  nombre: string
  ultimo: PatientMessageRaw
  noLeidos: number
}

export interface AntecedentesControl {
  paciente: {
    name: string
    document: string | null
    birthdate: string | null
    sex: string | null
    phone: string | null
    insurance: string | null
    allergies: string | null
    blood_type: string | null
    medical_history: string | null
  }
  antecedentes: Array<{ title: string | null; kind: string | null; observations: string | null }>
  ultimaConsulta: { consulted_at: string; diagnosis: string | null; reason: string | null; profesional: string | null } | null
  visitas: Array<{ tipo: 'Consulta' | 'Urgencia' | 'Hospitalización'; fecha: string; dx: string | null; profesional: string | null }>
}
