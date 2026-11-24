export type TriageLevel = 1 | 2 | 3 | 4 | 5

export type EstadoErVisit = 'espera' | 'en_atencion' | 'finalizado'

export type Disposition = 'domicilio' | 'hospitalizado' | 'control' | 'derivado' | 'retiro_voluntario' | 'fallecido'

/**
 * Igual al `select` de `loadER()` (index.html:6469-6470), con los campos
 * extra que solo trae `openERFicha()` (index.html:6589, un segundo fetch
 * fila-por-fila) marcados opcionales — el tablero no los pide, la ficha sí.
 */
export interface ErVisit {
  id: string
  patient_id: string
  professional_id: string | null
  arrived_at: string
  care_started_at?: string | null
  finished_at: string | null
  chief_complaint: string | null
  triage_level: TriageLevel | null
  triaged_at?: string | null
  box: string | null
  status: EstadoErVisit
  disposition: Disposition | null
  hypothesis?: string | null
  diagnosis?: string | null
  patients: {
    name: string
    birthdate: string | null
    document: string | null
    /** Solo en la ficha (`cargarVisita`). */
    document_type?: string | null
    phone: string | null
    sex: string | null
    allergies: string | null
    medical_history?: string | null
  } | null
  professionals: { name: string } | null
}

export type TabFicha = 'categorizador' | 'dato' | 'interconsultor' | 'resultados' | 'historial' | 'enfermeria' | 'cuentas'

/** Igual a `vital_signs` (index.html:7166-7212). */
export interface VitalSign {
  id: string
  measured_at: string
  bp_systolic: number | null
  bp_diastolic: number | null
  heart_rate: number | null
  spo2: number | null
  temperature: number | null
  resp_rate: number | null
  weight_kg: number | null
  pain_eva: number | null
}

/** Igual a `NOTE_LABELS` de index.html:6885 — los 7 tipos: 5 los usa "Dato médico", `procedimiento`/`enfermeria` los usa "Enfermería" (T4.urg.7). */
export type TipoNota = 'anamnesis' | 'examen_fisico' | 'evolucion' | 'tratamiento' | 'indicaciones_alta' | 'procedimiento' | 'enfermeria'

/** Igual a `clinical_notes` (index.html:6868-6897). */
export interface NotaClinica {
  id: string
  created_at: string
  content: string
  kind: TipoNota
  professionals: { name: string } | null
}

/** Igual a `EXAM_CATS` de index.html:7900-7911. */
export type CategoriaExamen =
  | 'laboratorio'
  | 'imagenologia'
  | 'anatomia_patologica'
  | 'cardiologia'
  | 'broncopulmonar'
  | 'oftalmologia'
  | 'otorrinolaringologia'
  | 'ginecologia'
  | 'neurologia'
  | 'otros'

export type EstadoResultado = 'solicitado' | 'resultado'

/** Igual a `exam_results` (index.html:7962-7982) — resultados del paciente, no solo de este encuentro. */
export interface ExamResult {
  id: string
  name: string
  category: CategoriaExamen
  status: EstadoResultado
  performed_at: string | null
  report: string | null
  file_url: string | null
  created_at: string
}

export type EstadoValor = 'bajo' | 'normal' | 'alto' | 'sin_rango' | 'no_numerico'

/** Un valor de un resultado (`examen_valores`). */
export interface ValorExamen {
  analito: string
  valor: string
  unidad?: string | null
  ref_min?: number | null
  ref_max?: number | null
  estado?: EstadoValor
}

export interface RangoSugerido {
  analito: string
  unidad: string | null
  ref_min: number | null
  ref_max: number | null
  nota: string | null
}

export interface RespuestaResultadoCargar {
  ok: boolean
  id: string
  completo_solicitado: boolean
  valores: number
}

/** Igual a `exam_orders` con `category:'interconsulta'` en sus `items` (index.html:6832-6859). */
export interface Interconsulta {
  id: string
  name: string
  clinical: string | null
}

/** Igual a `billing_charges` (index.html:6780-6799). */
export interface CargoFacturado {
  id: string
  category: string
  description: string
  quantity: number
  amount: number
  currency: string
  charged_at: string
}

/** Igual a `admissions`/`er_visits`/`consultations` resumidos por `loadERHistorial()` (index.html:6987-7020). */
export interface EpisodioHistorial {
  id: string
  tipo: 'H' | 'U' | 'C'
  fecha: string | null
  diagnostico: string | null
  profesional: { name: string; specialty?: string | null } | null
}

/** Igual a un renglón de `prescriptions.items` (`collectRxItems()`, index.html:5543-5550). */
export interface ItemReceta {
  medication: string
  dose: string
  instructions: string
}

/** Igual a `prescriptions` (index.html:5645-5659). */
export interface Receta {
  id: string
  items: ItemReceta[]
  notes: string | null
  created_at: string
}

export type SeveridadInteraccion = 'grave' | 'moderada' | 'leve'

/** Igual a la respuesta de `rx_validar` que consume `rxRevisar()` (index.html:5573-5639). */
export interface RxValidarResponse {
  ok?: boolean
  hay_alertas?: boolean
  alergias?: Array<{ medicamento: string; motivo: string }>
  alergias_declaradas?: string | null
  interacciones?: Array<{ a: string; b: string; severidad: SeveridadInteraccion; efecto: string; conducta?: string | null; origen?: string }>
  duplicados?: string[]
  sin_reconocer?: string[]
}

export interface ResultadoRxValidar {
  /** `true` si el RPC en sí falló (error de red, RPC caído, etc.) — el caso fail-open. */
  fallo: boolean
  data: RxValidarResponse | null
}

export type EstadoMedicamento = 'pendiente' | 'administrado' | 'suspendido'

/** Igual a `medication_orders` (index.html:7231-7260). */
export interface MedicationOrder {
  id: string
  medication: string
  dose: string | null
  route: string | null
  frequency: string | null
  status: EstadoMedicamento
  ordered_at: string
  administered_at: string | null
}

/** Igual a un renglón de `exam_orders.items` (index.html:7572-7599), sin los de `category:'interconsulta'` — esos van en la pestaña Interconsultor. */
export interface OrdenExamenItem {
  orderId: string
  name: string
  category: CategoriaExamen
  createdAt: string
}

/** Igual al resultado de `cargar_a_cuenta()` que interpreta `chargeItem()` (index.html:7560-7569). */
export interface RespuestaCargarACuenta {
  ok?: boolean
  error?: string
  sin_precio?: boolean
  aviso?: string
}

/**
 * Igual al `select` compartido por `printERSummary()`/`printAltaCompletaER()`
 * (index.html:7041 y :7077): la visita con paciente y profesional completos
 * (`specialty`/`license` para la firma), más las 4 tablas que se imprimen.
 */
export interface DatosImpresionER {
  visita: {
    id: string
    arrived_at: string
    chief_complaint: string | null
    diagnosis: string | null
    disposition: Disposition | null
    patients: { name: string; birthdate: string | null; document: string | null } | null
    professionals: { name: string; specialty: string | null; license: string | null } | null
  }
  vitales: VitalSign[]
  medicamentos: MedicationOrder[]
  notas: NotaClinica[]
  recetaItems: ItemReceta[]
}

/** Claves de `SCALE_INFO` (index.html:7672-7675). */
export type TipoEscala = 'downton' | 'braden'

/** Igual a `nursing_scales` (index.html:7672-7714). */
export interface NursingScale {
  id: string
  scale: TipoEscala
  score: number
  risk_level: string
  measured_at: string
  detail: { notes: string | null } | null
}

/** Igual a `nursing_catheters` (index.html:7750-7773). */
export interface NursingCatheter {
  id: string
  catheter_type: string
  location: string | null
  installed_at: string | null
  removed_at: string | null
  notes: string | null
}

/** Igual a la fila de `loadEnfMeds()` (index.html:7602-7620): `medication_orders` con el nombre del profesional. */
export interface MedicamentoEnfermeria {
  id: string
  medication: string
  dose: string | null
  route: string | null
  frequency: string | null
  status: EstadoMedicamento
  ordered_at: string
  administered_at: string | null
  professionals: { name: string } | null
}
