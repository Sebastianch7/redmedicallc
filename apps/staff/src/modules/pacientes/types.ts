export interface Paciente {
  id: string
  organization_id: string
  name: string
  document: string | null
  /** Tipo de documento (`core/pais.ts`, `TIPOS_DOCUMENTO`); null en las fichas anteriores al 2026-10-06. */
  document_type: string | null
  phone: string | null
  email: string | null
  birthdate: string | null
  address: string | null
  created_at: string
  sex: string | null
  blood_type: string | null
  allergies: string | null
  medical_history: string | null
  notes: string | null
  insurance: string | null
  portal_history_access: boolean | null
}

/** "Ficha del paciente" (T4.pac.1) — igual a `openPatientDetail()` de index.html:4579-4599. */
export type TabFichaPaciente = 'ficha' | 'historia' | 'documentos'

/** Igual al `select` de `renderHistoria()`, index.html:4832-4836 (T4.pac.2). */
export interface EpisodioConsulta {
  id: string
  appointment_id: string | null
  consulted_at: string
  reason: string | null
  diagnosis: string | null
  professionals: { name: string } | null
}
/** Cita de la agenda con sus marcas de tiempo — la trazabilidad de la cita en la historia clínica. */
export interface EpisodioCita {
  id: string
  starts_at: string
  status: string
  reason: string | null
  origen: string | null
  is_telemedicine: boolean | null
  created_at: string
  arrived_at: string | null
  attended_at: string | null
  closed_at: string | null
  cancelled_at: string | null
  cancel_reason: string | null
  professionals: { name: string } | null
}
export interface EpisodioUrgenciaPac {
  id: string
  arrived_at: string
  chief_complaint: string | null
  diagnosis: string | null
  professionals: { name: string } | null
}
export interface EpisodioHospitalizacionPac {
  id: string
  admitted_at: string
  reason: string | null
  diagnosis: string | null
  status: string
  professionals: { name: string } | null
}

export interface HistoriaPaciente {
  citas: EpisodioCita[]
  consultas: EpisodioConsulta[]
  urgencias: EpisodioUrgenciaPac[]
  hospitalizaciones: EpisodioHospitalizacionPac[]
}

/** Igual a `consultations` — usado por el editor de consulta (T4.pac.5). */
export interface Consultation {
  id: string
  patient_id: string
  professional_id: string | null
  consulted_at: string
  reason: string | null
  anamnesis: string | null
  weight_kg: number | null
  height_cm: number | null
  blood_pressure: string | null
  heart_rate: number | null
  temperature_c: number | null
  physical_exam: string | null
  diagnosis: string | null
  indications: string | null
}

/** Igual a un elemento de `sb.storage.from('documentos').list()`, index.html:4628-4645. */
export interface DocumentoPaciente {
  name: string
  path: string
  created_at: string
  sizeKb: number | null
}

/** Igual al RPC `consentimiento_de`, usado en `pintarConsentDatos()` (index.html:4723-4748). */
export interface ConsentimientoDatos {
  firmado: boolean
  alcance?: string
  version?: string
  fecha?: string
  firmante?: string
  parentesco?: string | null
  documento?: string | null
  acuerdo_institucion?: boolean
}

/** Igual al `select` de `openPatientExams()`, index.html:4967-4970. */
export interface ExamOrderResumen {
  id: string
  created_at: string
  items: Array<{ name?: string; category?: string }>
  clinical_info: string | null
  professionals: { name: string } | null
}
export interface ExamResultResumen {
  performed_at: string | null
  name: string | null
  category: string | null
  status: string | null
  report: string | null
  file_url: string | null
}
