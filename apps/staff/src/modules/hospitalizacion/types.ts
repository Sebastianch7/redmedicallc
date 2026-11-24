export type EstadoAdmision = 'activo' | 'alta'

/** Las 8 pestañas de `admTab()` (index.html:8231-8241 y :8485-8501). */
export type TabAdmision = 'perfil' | 'ingreso' | 'evolucion' | 'cirugias' | 'epicrisis' | 'historial' | 'enfermeria' | 'menuenf'

/**
 * Igual al `select` de `loadHosp()` (index.html:8092) — el listado no trae
 * `allergies`/`medical_history` (eso solo lo pide `openAdmFicha()`, ver
 * `AdmisionFicha`).
 */
export interface Admission {
  id: string
  patient_id: string
  professional_id: string | null
  room: string | null
  bed: string | null
  reason: string | null
  diagnosis: string | null
  admitted_at: string
  discharged_at: string | null
  status: EstadoAdmision
  patients: { name: string; birthdate: string | null; document: string | null } | null
  professionals: { name: string } | null
}

/** Las 15 claves de `ing-seg`/`segKeys` (index.html:8297 y :8681) — segmentos del examen físico. */
export type SegmentoFisico =
  | 'cabeza'
  | 'isocoria'
  | 'rfm'
  | 'piel'
  | 'cuello'
  | 'extremidades'
  | 'torax'
  | 'corazon'
  | 'pulmones'
  | 'mamas'
  | 'abdomen'
  | 'hernias'
  | 'neurologico'
  | 'tacto_ginecologico'
  | 'tacto_rectal'

/** Igual a la forma de `data`/`ig` que arma/lee `saveIngreso(id)`/`openAdmFicha()` (index.html:8278-8299 y :8684). */
export interface IngresoData {
  motivo: string
  historia: string
  hipotesis: string
  procedencia: string
  antecedentes: string
  dx: string
  examtipo: 'segmentario' | 'general'
  general: string
  seg: Partial<Record<SegmentoFisico, string>>
}

/** Igual a la forma de `ed` que arma/lee `collectEpicrisis()`/`saveEpicrisis()` (index.html:8706-8720 y :8779-8787). */
export interface EpicrisisData {
  dx_egreso: string | null
  resumen: string | null
  tratamientos: string | null
  operacion: '' | 'no' | 'si' | null
  infeccion: '' | 'no' | 'si' | null
  indicaciones: string | null
  pendientes: string | null
  destino: 'Domicilio' | 'Traslado' | 'Fallecido' | null
  control: string | null
  fecha_alta: string | null
  medico_id: string | null
  dx_cie: string | null
  enf_resumen: string | null
  enf_estado: string | null
  enf_cuidados: string | null
  enf_dispositivos: string | null
  enf_educacion: string | null
  enf_indicaciones: string | null
}

/** Igual al `select` de `openAdmFicha()` (index.html:8203), con antecedentes/alergias completos. */
export interface AdmisionFicha extends Admission {
  ingreso_data: Partial<IngresoData> | null
  epicrisis_data: Partial<EpicrisisData> | null
  /** Columna vieja de texto libre, previa a `epicrisis_data` — igual al fallback `ed.resumen||a.epicrisis` (index.html:8384). */
  epicrisis: string | null
  patients:
    | {
        name: string
        birthdate: string | null
        document: string | null
        document_type?: string | null
        phone: string | null
        allergies: string | null
        medical_history: string | null
      }
    | null
}

/** Igual al `select` de `printEpicrisis()` (index.html:8746). */
export interface DatosImpresionEpicrisis {
  admitted_at: string
  discharged_at: string | null
  diagnosis: string | null
  epicrisis_data: Partial<EpicrisisData> | null
  patients: { name: string; document: string | null; birthdate: string | null } | null
  professionals: { name: string } | null
}

export type EstadoCirugia = 'programada' | 'realizada' | 'suspendida'

/** Igual a `surgeries` (index.html:8533-8598). */
export interface Surgery {
  id: string
  procedure: string
  professional_id: string | null
  surgeon: string | null
  anesthesia: string | null
  scheduled_at: string | null
  performed_at: string | null
  status: EstadoCirugia
  findings: string | null
  notes: string | null
  professionals: { name: string } | null
}

/** Igual a `ANT_KINDS` de index.html:7732 — tipos de `patient_antecedents` (nivel paciente, no encuentro). */
export type TipoAntecedente = 'ALERGIAS' | 'MORBIDOS' | 'QUIRURGICOS' | 'MEDICAMENTOS' | 'HABITOS' | 'FAMILIARES' | 'GINECO' | 'OTROS'

export interface PatientAntecedente {
  id: string
  kind: TipoAntecedente
  title: string | null
  observations: string | null
  created_at: string
}

/** `ingreso`/`egreso` — igual al `<select id="fb-kind">` de `menuEnf('balance')` (index.html:8605). */
export type TipoBalanceHidrico = 'ingreso' | 'egreso'

/** Igual a `fluid_balance` (index.html:8648-8669) — solo se ve en "Menú enfermería" de Hospitalización. */
export interface FluidBalanceEntry {
  id: string
  kind: TipoBalanceHidrico
  concept: string | null
  amount_ml: number
  measured_at: string
}
