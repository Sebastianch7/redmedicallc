import { sb } from '../../core/supabase'
import { useEstadoStaff } from '../../core/estado'
import { toISO } from '../agenda/fechaCalendario'
import { docCol, docLink, encCol, encLink, type Encuentro, type EncuentroDocumento } from '@redmedica/domain-encuentro'
import { SCALE_INFO } from './constants'
import { edadEnMeses } from './helpers'
import type { CargoFacturado, EstadoValor, RangoSugerido, RespuestaResultadoCargar, ValorExamen, CategoriaExamen, DatosImpresionER, Disposition, EpisodioHistorial, ErVisit, EstadoResultado, ExamResult, Interconsulta, ItemReceta, MedicamentoEnfermeria, MedicationOrder, NotaClinica, NursingCatheter, NursingScale, OrdenExamenItem, Receta, RespuestaCargarACuenta, ResultadoRxValidar, RxValidarResponse, TipoEscala, TipoNota, TriageLevel, VitalSign } from './types'

/** Igual a `loadER()` de index.html:6465-6475. */
export async function cargarER(fecha: string): Promise<ErVisit[]> {
  const desde = new Date(fecha + 'T00:00:00').toISOString()
  const hasta = new Date(fecha + 'T23:59:59.999').toISOString()
  const { data, error } = await sb
    .from('er_visits')
    .select('*, patients(name,birthdate,document,phone,sex,allergies), professionals(name)')
    .gte('arrived_at', desde)
    .lte('arrived_at', hasta)
    .order('arrived_at', { ascending: true })
  if (error) throw new Error('Error cargando urgencia')
  return (data as unknown as ErVisit[]) || []
}

export interface DatosIngresoUrgencia {
  patientId: string
  motivo: string
  fecha: string
  hora: string
}

/** Igual al `insert` de `saveIntake()` (index.html:6576). */
export async function crearIngresoUrgencia(d: DatosIngresoUrgencia): Promise<void> {
  const { orgId } = useEstadoStaff()
  const arrivedAt = toISO(d.fecha, d.hora || '00:00')
  const { error } = await sb
    .from('er_visits')
    .insert({ organization_id: orgId.value || '', patient_id: d.patientId, chief_complaint: d.motivo.trim() || null, arrived_at: arrivedAt, status: 'espera' })
  if (error) throw new Error('Error: ' + error.message)
}

/** Igual al fetch de `openERFicha()` (index.html:6589). */
export async function cargarERVisita(id: string): Promise<ErVisit | null> {
  const { data, error } = await sb
    .from('er_visits')
    .select('*, patients(name,birthdate,document,document_type,phone,sex,allergies,medical_history)')
    .eq('id', id)
    .maybeSingle()
  if (error || !data) return null
  return data as unknown as ErVisit
}

/** Igual a `setTriage()` de index.html:6804-6810 (guarda apenas se elige, sin botón aparte). */
export async function setTriage(erVisitId: string, nivel: TriageLevel): Promise<void> {
  const { error } = await sb.from('er_visits').update({ triage_level: nivel }).eq('id', erVisitId)
  if (error) throw new Error(error.message)
}

export interface DatosCategorizacion {
  motivo: string
  box: string
  /** `true` si esta visita todavía no tenía `triaged_at` — dispara el sello de fecha, igual a `!cur.triaged_at` de index.html:6823/7822. */
  esPrimeraCategorizacion: boolean
}

/** Igual a `saveCategorizacion()` de index.html:6818-6828. */
export async function guardarCategorizacion(erVisitId: string, d: DatosCategorizacion): Promise<void> {
  const upd: { chief_complaint: string | null; box: string | null; triaged_at?: string } = {
    chief_complaint: d.motivo.trim() || null,
    box: d.box.trim() || null,
  }
  if (d.esPrimeraCategorizacion) upd.triaged_at = new Date().toISOString()
  const { error } = await sb.from('er_visits').update(upd).eq('id', erVisitId)
  if (error) throw new Error(error.message)
}

/** Igual a `loadVitals()` de index.html:7162-7166 (sin el HTML). */
export async function cargarVitales(enc: Encuentro): Promise<VitalSign[]> {
  const { data, error } = await sb.from('vital_signs').select('*').eq(encCol(enc), enc.id).order('measured_at', { ascending: false })
  if (error) return []
  return (data as unknown as VitalSign[]) || []
}

export interface DatosVital {
  bpSystolic: number | null
  bpDiastolic: number | null
  heartRate: number | null
  spo2: number | null
  temperature: number | null
  respRate: number | null
  weightKg: number | null
  painEva: number | null
}

/** Igual a `addVital()` de index.html:7205-7218. */
export async function agregarVital(enc: Encuentro, d: DatosVital): Promise<void> {
  const { orgId } = useEstadoStaff()
  const payload = {
    organization_id: orgId.value || '',
    patient_id: enc.patientId,
    ...encLink(enc),
    heart_rate: d.heartRate,
    spo2: d.spo2,
    bp_systolic: d.bpSystolic,
    bp_diastolic: d.bpDiastolic,
    resp_rate: d.respRate,
    temperature: d.temperature,
    weight_kg: d.weightKg,
    pain_eva: d.painEva,
  }
  const { error } = await sb.from('vital_signs').insert(payload)
  if (error) throw new Error(error.message)
}

/** Igual a `deleteVital()` de index.html:7221-7226. */
export async function eliminarVital(id: string): Promise<void> {
  const { error } = await sb.from('vital_signs').delete().eq('id', id)
  if (error) throw new Error('No se pudo eliminar')
}

/** Igual a `loadNotes()` de index.html:6868-6870. */
export async function cargarNotas(enc: Encuentro, kind: TipoNota): Promise<NotaClinica[]> {
  const { data, error } = await sb.from('clinical_notes').select('*, professionals(name)').eq(encCol(enc), enc.id).eq('kind', kind).order('created_at', { ascending: false })
  if (error) return []
  return (data as unknown as NotaClinica[]) || []
}

/** Igual a `addNote()`/`saveNoteModal()` de index.html:6887-6897 y :6970-6978 (mismo insert, dos disparadores distintos en el original). */
export async function agregarNota(enc: Encuentro, kind: TipoNota, content: string, profId: string | null): Promise<string> {
  const { orgId } = useEstadoStaff()
  const { data, error } = await sb
    .from('clinical_notes')
    .insert({ organization_id: orgId.value || '', patient_id: enc.patientId, ...encLink(enc), professional_id: profId, kind, content })
    .select('id')
    .single()
  if (error) throw new Error(error.message)
  return (data as { id: string }).id
}

/** Igual a `deleteNote()`/`deleteNoteModal()` de index.html:6899-6903 y :6980-6983. */
export async function eliminarNota(id: string): Promise<void> {
  const { error } = await sb.from('clinical_notes').delete().eq('id', id)
  if (error) throw new Error('No se pudo eliminar')
}

export interface DatosAtencion {
  motivo: string
  profId: string | null
  triageLevel: TriageLevel | null
  /** `true` si esta visita todavía no tenía `triaged_at` — dispara el sello de fecha, igual a `!cur.triaged_at` de index.html:6823/7822. */
  esPrimeraCategorizacion: boolean
}

/** Igual a `saveERData()` de index.html:7817-7826. */
export async function guardarDatosAtencion(erVisitId: string, d: DatosAtencion): Promise<void> {
  const upd: { chief_complaint: string | null; professional_id: string | null; triage_level: TriageLevel | null; triaged_at?: string } = {
    chief_complaint: d.motivo.trim() || null,
    professional_id: d.profId,
    triage_level: d.triageLevel,
  }
  if (d.triageLevel && d.esPrimeraCategorizacion) upd.triaged_at = new Date().toISOString()
  const { error } = await sb.from('er_visits').update(upd).eq('id', erVisitId)
  if (error) throw new Error(error.message)
}

/** Igual a `saveERHypothesis()` de index.html:7836-7840. */
export async function guardarHipotesis(erVisitId: string, texto: string): Promise<void> {
  const { error } = await sb.from('er_visits').update({ hypothesis: texto.trim() || null }).eq('id', erVisitId)
  if (error) throw new Error(error.message)
}

/** Igual a `saveERDiagnosis()` de index.html:7829-7834. */
export async function guardarDiagnostico(erVisitId: string, texto: string): Promise<void> {
  const { error } = await sb.from('er_visits').update({ diagnosis: texto.trim() || null }).eq('id', erVisitId)
  if (error) throw new Error(error.message)
}

/** Igual a `saveERDispo()` de index.html:7843-7846 (silencioso, sin toast — así es el original). */
export async function guardarDisposicion(erVisitId: string, dispo: Disposition | null): Promise<void> {
  await sb.from('er_visits').update({ disposition: dispo }).eq('id', erVisitId)
}

/** Igual a `finalizeER()` de index.html:7863-7869 (sin el modal de impresión conjunta — T4.urg.8). */
export async function finalizarAtencion(erVisitId: string, dispo: Disposition): Promise<void> {
  const { error } = await sb.from('er_visits').update({ status: 'finalizado', finished_at: new Date().toISOString(), disposition: dispo }).eq('id', erVisitId)
  if (error) throw new Error(error.message)
}

/** Igual a `reopenER()` de index.html:7882-7886. */
export async function reabrirAtencion(erVisitId: string): Promise<void> {
  const { error } = await sb.from('er_visits').update({ status: 'en_atencion', finished_at: null }).eq('id', erVisitId)
  if (error) throw new Error(error.message)
}

/** Igual a `deleteERVisit()` de index.html:7889-7894. */
export async function eliminarERVisita(erVisitId: string): Promise<void> {
  const { error } = await sb.from('er_visits').delete().eq('id', erVisitId)
  if (error) throw new Error('No se pudo eliminar')
}

/** Igual a `loadInterconsultas()` de index.html:6832-6839: interconsultas son `exam_orders` con un ítem `category:'interconsulta'`. */
export async function cargarInterconsultas(enc: Encuentro): Promise<Interconsulta[]> {
  const { data, error } = await sb.from('exam_orders').select('*').eq(encCol(enc), enc.id).order('created_at', { ascending: false })
  if (error) return []
  const out: Interconsulta[] = []
  for (const o of (data as unknown as Array<{ id: string; clinical_info: string | null; items: unknown }>) || []) {
    const items = Array.isArray(o.items) ? (o.items as Array<{ name: string; category: string }>) : []
    for (const it of items) {
      if (it.category === 'interconsulta') out.push({ id: o.id, name: it.name, clinical: o.clinical_info })
    }
  }
  return out
}

/** Igual a `saveInterconsulta()` de index.html:6852-6858. */
export async function crearInterconsulta(enc: Encuentro, especialidad: string, motivo: string, profId: string | null): Promise<void> {
  const { orgId } = useEstadoStaff()
  const { error } = await sb.from('exam_orders').insert({
    organization_id: orgId.value || '',
    patient_id: enc.patientId,
    ...encLink(enc),
    professional_id: profId,
    items: [{ name: 'Interconsulta a ' + especialidad, category: 'interconsulta' }],
    clinical_info: motivo.trim() || null,
  })
  if (error) throw new Error(error.message)
}

/** Igual a `delIndExam()` de index.html:7508 (una interconsulta es una fila entera de `exam_orders`, se borra completa). */
export async function eliminarInterconsulta(id: string): Promise<void> {
  const { error } = await sb.from('exam_orders').delete().eq('id', id)
  if (error) throw new Error('No se pudo eliminar')
}

/** Igual a `loadResults()` de index.html:7960-7965 (por paciente, no por encuentro — un resultado le sirve a cualquier atención suya). */
export async function cargarResultados(patientId: string, filtro: CategoriaExamen | 'todos'): Promise<ExamResult[]> {
  let q = sb.from('exam_results').select('*').eq('patient_id', patientId).order('created_at', { ascending: false })
  if (filtro !== 'todos') q = q.eq('category', filtro)
  const { data, error } = await q
  if (error) return []
  return (data as unknown as ExamResult[]) || []
}

export interface DatosResultado {
  category: CategoriaExamen
  status: EstadoResultado
  name: string
  performedAt: string
  report: string
  fileUrl: string
}

/**
 * Igual a `addResult()` de index.html:7977-7987, pero por `resultado_cargar`
 * (supabase/_respaldo_examenes/2026-10-09): guarda los valores con su rango
 * y, si el paciente tenía ese examen "solicitado" por una orden, completa esa
 * fila (así el médico que lo pidió recibe su control). El aviso al paciente
 * (en la app y por WhatsApp `resultado_listo`) lo da la base al quedar en
 * "resultado" — ya no depende de este navegador. `erVisitId` en `null` =
 * resultado suelto del paciente (carga masiva, `modules/resultados`).
 */
export async function agregarResultado(patientId: string, erVisitId: string | null, d: DatosResultado, valores?: ValorExamen[]): Promise<RespuestaResultadoCargar> {
  return resultadoCargar({ patient_id: patientId, er_visit_id: erVisitId, ...cuerpoResultado(d), ...(valores ? { valores: cuerpoValores(valores) } : {}) })
}

/** Igual a `saveResult()` de index.html:7978-7986 (ver `agregarResultado()`: el aviso al pasar a "resultado" lo da la base). */
export async function actualizarResultado(r: ExamResult, _patientId: string, d: DatosResultado, valores?: ValorExamen[]): Promise<RespuestaResultadoCargar> {
  return resultadoCargar({ id: r.id, ...cuerpoResultado(d), ...(valores ? { valores: cuerpoValores(valores) } : {}) })
}

function cuerpoResultado(d: DatosResultado) {
  return { category: d.category, status: d.status, name: d.name.trim(), performed_at: d.performedAt || null, report: d.report.trim() || null, file_url: d.fileUrl.trim() || null }
}

function cuerpoValores(valores: ValorExamen[]) {
  return valores
    .filter((v) => v.analito.trim() && v.valor.trim())
    .map((v) => ({ analito: v.analito.trim(), valor: v.valor.trim(), unidad: v.unidad?.trim() || null, ref_min: v.ref_min ?? null, ref_max: v.ref_max ?? null }))
}

async function resultadoCargar(p: Record<string, unknown>): Promise<RespuestaResultadoCargar> {
  const { data, error } = await sb.rpc('resultado_cargar', { p: p as never })
  if (error) throw new Error(error.message)
  return data as unknown as RespuestaResultadoCargar
}

/** Valores cargados de un resultado, en orden. */
export async function cargarValoresResultado(resultId: string): Promise<ValorExamen[]> {
  const { data, error } = await sb.from('examen_valores').select('analito,valor,unidad,ref_min,ref_max,estado').eq('exam_result_id', resultId).order('orden')
  if (error) throw new Error(error.message)
  return (data || []).map((v) => ({ analito: v.analito, valor: v.valor, unidad: v.unidad ?? '', ref_min: v.ref_min, ref_max: v.ref_max, estado: v.estado as EstadoValor }))
}

/** Unidad y rango que aplican a este paciente (sexo y edad; los de la clínica mandan sobre los globales). */
export async function rangoSugerido(patientId: string, analito: string): Promise<RangoSugerido | null> {
  const { data, error } = await sb.rpc('rango_sugerido', { p_patient: patientId, p_analito: analito })
  if (error) return null
  return (data as unknown as RangoSugerido | null) ?? null
}

/** Nombres de analito con rango cargado (globales + de la clínica), para sugerir al escribir. */
export async function cargarAnalitos(): Promise<string[]> {
  const { data } = await sb.from('rangos_referencia').select('analito').order('analito')
  return [...new Set((data || []).map((r) => r.analito))]
}

/** Igual a `deleteResult()` de index.html:7988-7993. La base solo deja borrar a dirección, médicos, laboratorio e imagenología (`erres_delete`). */
export async function eliminarResultado(id: string): Promise<void> {
  const { error } = await sb.from('exam_results').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/** Igual a `loadERHistorial()` de index.html:6987-7020 (sin el mini-resumen combinado, solo usado en "Dato médico" — T4.pac). */
export async function cargarHistorial(patientId: string, currentVisitId: string): Promise<EpisodioHistorial[]> {
  const [adm, ervs, cons] = await Promise.all([
    sb.from('admissions').select('id,admitted_at,diagnosis,professionals(name,specialty)').eq('patient_id', patientId).order('admitted_at', { ascending: false }),
    sb.from('er_visits').select('id,arrived_at,diagnosis,chief_complaint,professionals(name,specialty)').eq('patient_id', patientId).order('arrived_at', { ascending: false }),
    sb.from('consultations').select('id,consulted_at,diagnosis,professionals(name,specialty)').eq('patient_id', patientId).order('consulted_at', { ascending: false }),
  ])
  type Fila = { id: string; diagnosis?: string | null; chief_complaint?: string | null; professionals: { name: string; specialty?: string | null } | null }
  const admRows = ((adm.data as unknown as (Fila & { admitted_at: string })[]) || []).filter((x) => x.id !== currentVisitId)
  const erRows = ((ervs.data as unknown as (Fila & { arrived_at: string })[]) || []).filter((x) => x.id !== currentVisitId)
  const conRows = (cons.data as unknown as (Fila & { consulted_at: string })[]) || []
  const out: EpisodioHistorial[] = []
  for (const r of admRows) out.push({ id: r.id, tipo: 'H', fecha: r.admitted_at, diagnostico: r.diagnosis || null, profesional: r.professionals })
  for (const r of erRows) out.push({ id: r.id, tipo: 'U', fecha: r.arrived_at, diagnostico: r.diagnosis || r.chief_complaint || null, profesional: r.professionals })
  for (const r of conRows) out.push({ id: r.id, tipo: 'C', fecha: r.consulted_at, diagnostico: r.diagnosis || null, profesional: r.professionals })
  return out
}

/** Igual a `loadCuentaER()` de index.html:6780-6799. */
export async function cargarCuentaER(erVisitId: string): Promise<CargoFacturado[]> {
  const { data, error } = await sb.from('billing_charges').select('*').eq('er_visit_id', erVisitId).neq('status', 'anulado').order('category', { ascending: true }).order('charged_at', { ascending: true })
  if (error) return []
  return (data as unknown as CargoFacturado[]) || []
}

/**
 * Igual al `try/catch` de `rxRevisar()` (index.html:5573-5583) — **riesgo alto,
 * fail-open a propósito** (`PLAN_MIGRACION.md` §5): si `rx_validar` falla, esta
 * función NO decide nada por su cuenta, solo informa que falló (`fallo:true`)
 * — es `decidirRevisionReceta()` (`helpers.ts`) quien traduce eso en "dejar
 * pasar la receta sin bloquear". Separado en dos funciones puras (fetch acá,
 * decisión en `helpers.ts`) justamente para poder testear el fail-open sin
 * tocar Supabase de verdad (T4.urg.5).
 */
export async function rxValidar(patientId: string, items: ItemReceta[]): Promise<ResultadoRxValidar> {
  try {
    const { data, error } = await sb.rpc('rx_validar', { p_patient: patientId, p_items: items as unknown as Record<string, string>[] })
    if (error) throw error
    return { fallo: false, data: data as unknown as RxValidarResponse }
  } catch {
    return { fallo: true, data: null }
  }
}

/**
 * Igual al `sb.rpc('record_audit', ...)` de `rxCerrarAlerta(true)` (index.html:5562-5566)
 * — se registra **solo** cuando el médico decide emitir a pesar de la alerta.
 * Fire-and-forget a propósito, igual que el original ("sin `.then()` la
 * librería de Supabase nunca envía la consulta" — con `.catch()` alcanza acá).
 */
export function registrarRecetaConAlerta(patientId: string, resumen: string): void {
  sb.rpc('record_audit', { p_action: 'receta_emitida_con_alerta', p_entity_type: 'prescription', p_patient_id: patientId, p_detail: resumen }).then(
    () => {},
    () => {}
  )
}

/** Igual al `select` de `openRxEditor()`/`prescriptions` filtradas por encuentro (no está en el original como listado propio — la ficha de urgencia no tenía una lista de recetas separada del "+Nueva", se arma acá para la pestaña). */
export async function cargarRecetas(enc: EncuentroDocumento): Promise<Receta[]> {
  const { data, error } = await sb.from('prescriptions').select('id,items,notes,created_at').eq(docCol(enc), enc.id).order('created_at', { ascending: false })
  if (error) return []
  return (data as unknown as Receta[]) || []
}

/** Igual a la rama de `saveRx()` que arma el payload y guarda (index.html:5645-5659) — en urgencia, hospitalización o consulta (`docLink()`). */
export async function guardarReceta(enc: EncuentroDocumento, rxId: string | null, items: ItemReceta[], notes: string): Promise<string> {
  const { orgId } = useEstadoStaff()
  const payload = {
    organization_id: orgId.value || '',
    patient_id: enc.patientId,
    professional_id: enc.professionalId ?? null,
    notes: notes.trim() || null,
    items: items as unknown as Record<string, string>[],
    ...docLink(enc),
  }
  if (rxId) {
    const { error } = await sb.from('prescriptions').update(payload).eq('id', rxId)
    if (error) throw new Error(error.message)
    return rxId
  }
  const { data, error } = await sb.from('prescriptions').insert(payload).select('id').single()
  if (error || !data) throw new Error(error?.message || 'No se pudo guardar')
  return data.id
}

/* ============================================================
   AYUDAS DEL EDITOR DE RECETAS — buscador de medicamentos, dosis
   pediátrica y paquetes de receta (T5.18). Igual a `rxSugerir()`/
   `rxDosisPediatrica()`/`rxCargarPaciente()`/`loadRxPackages()` de
   index.html:5094-5180, :5406-5500.
   ============================================================ */
export interface SugerenciaMedicamento {
  generico: string
  dosis: string | null
  via: string | null
  comerciales: string[] | null
  notas: string | null
}

/** Igual a `rxSugerir()`: catálogo de medicamentos (`buscar_medicamento`), hasta 7. */
export async function buscarMedicamento(texto: string): Promise<SugerenciaMedicamento[]> {
  const { data, error } = await sb.rpc('buscar_medicamento', { p_texto: texto, p_limite: 7 })
  if (error) return []
  return (data as unknown as SugerenciaMedicamento[]) || []
}

export interface ContextoPediatrico {
  edadMeses: number | null
  peso: number | null
  pesoFecha: string | null
  esPediatrico: boolean
}

/** Igual a `rxCargarPaciente()`: edad en meses y el peso de la última consulta que lo registró. */
export async function cargarContextoPediatrico(patientId: string): Promise<ContextoPediatrico | null> {
  const { data: p } = await sb.from('patients').select('birthdate').eq('id', patientId).maybeSingle()
  if (!p) return null
  const meses = edadEnMeses(p.birthdate, new Date())
  const { data: c } = await sb.from('consultations').select('weight_kg,consulted_at').eq('patient_id', patientId).not('weight_kg', 'is', null).order('consulted_at', { ascending: false }).limit(1)
  const ultima = (c as Array<{ weight_kg: number; consulted_at: string }> | null)?.[0]
  return { edadMeses: meses, peso: ultima ? Number(ultima.weight_kg) : null, pesoFecha: ultima?.consulted_at ?? null, esPediatrico: meses != null && meses < 180 }
}

export interface DosisPediatrica {
  ok?: boolean
  error?: string
  generico?: string
  contraindicado?: boolean
  advertencia?: string
  resumen?: string
  advertencias?: string[]
  por_toma_min?: number
  por_toma_max?: number
  tomas_dia?: number
  via?: string
}

/** Igual a `rxDosisPediatrica()`: el rango lo calcula la base (`dosis_pediatrica`). El médico decide. */
export async function dosisPediatrica(medicamento: string, pesoKg: number, edadMeses: number | null): Promise<DosisPediatrica | null> {
  const { data, error } = await sb.rpc('dosis_pediatrica', { p_medicamento: medicamento, p_peso_kg: pesoKg, p_edad_meses: edadMeses ?? undefined })
  if (error) return null
  return (data as unknown as DosisPediatrica) || null
}

export interface PaqueteReceta {
  id: string
  name: string
  items: ItemReceta[]
}

/** Igual a `loadRxPackages()`: "Mis recetas" — son de cada profesional (la base filtra por `owner_id`). */
export async function cargarPaquetesReceta(): Promise<PaqueteReceta[]> {
  const { data, error } = await sb.from('rx_packages').select('id,name,items').order('created_at', { ascending: false })
  if (error) return []
  return ((data as Array<{ id: string; name: string; items: unknown }>) || []).map((p) => ({ id: p.id, name: p.name, items: Array.isArray(p.items) ? (p.items as ItemReceta[]) : [] }))
}

/** Igual a `saveRxAsPackage()`. */
export async function guardarPaqueteReceta(name: string, items: ItemReceta[]): Promise<void> {
  const { orgId } = useEstadoStaff()
  const { error } = await sb.from('rx_packages').insert({ organization_id: orgId.value || '', name, items: items as unknown as Record<string, string>[] })
  if (error) throw new Error(error.message)
}

export async function eliminarPaqueteReceta(id: string): Promise<void> {
  const { error } = await sb.from('rx_packages').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/** Igual a `deleteRx()` de index.html:5661-5666. */
export async function eliminarReceta(rxId: string): Promise<void> {
  const { error } = await sb.from('prescriptions').delete().eq('id', rxId)
  if (error) throw new Error('No se pudo eliminar')
}

/**
 * Igual a `chargeItem()` de index.html:7560-7569 — **riesgo alto**
 * (`PLAN_MIGRACION.md` §5): el cargo lo hace la base (`cargar_a_cuenta`),
 * nunca la pantalla insertando directo en facturación; y a diferencia de un
 * `catch` vacío, acá **todo** error queda visible — se devuelve el mensaje
 * exacto para que el llamador lo muestre en un toast, nunca en silencio.
 */
export async function cargarACuenta(enc: EncuentroDocumento, sourceType: string, name: string, category: string): Promise<{ ok: boolean; mensaje?: string }> {
  const { data, error } = await sb.rpc('cargar_a_cuenta', {
    p_tipo: sourceType,
    p_nombre: name,
    p_categoria: category,
    p_patient: enc.patientId,
    p_admission: enc.kind === 'adm' ? enc.id : undefined,
    p_er_visit: enc.kind === 'er' ? enc.id : undefined,
    p_consultation: enc.kind === 'consulta' ? enc.id : undefined,
    p_cantidad: 1,
  })
  if (error) return { ok: false, mensaje: 'No se pudo cargar a la cuenta: ' + error.message }
  const d = data as unknown as RespuestaCargarACuenta
  if (d && d.ok === false) return { ok: false, mensaje: 'No se cargó a la cuenta: ' + d.error }
  if (d && d.sin_precio) return { ok: true, mensaje: d.aviso }
  return { ok: true }
}

/** Igual a `loadMeds()` de index.html:7231-7247 (sin el HTML). */
export async function cargarMedicamentos(enc: Encuentro): Promise<MedicationOrder[]> {
  const { data, error } = await sb.from('medication_orders').select('*').eq(encCol(enc), enc.id).order('ordered_at', { ascending: false })
  if (error) return []
  return (data as unknown as MedicationOrder[]) || []
}

export interface DatosMedicamento {
  medication: string
  dose: string
  route: string
  frequency: string
}

/** Igual a `addMed()` de index.html:7249-7261 (el `chargeItem()` de después queda a cargo del composable, para poder mostrar su propio toast si hace falta). */
export async function agregarMedicamento(enc: Encuentro, d: DatosMedicamento): Promise<void> {
  const { orgId } = useEstadoStaff()
  const { error } = await sb.from('medication_orders').insert({
    organization_id: orgId.value || '',
    patient_id: enc.patientId,
    ...encLink(enc),
    professional_id: enc.professionalId,
    medication: d.medication.trim(),
    dose: d.dose.trim() || null,
    route: d.route.trim() || null,
    frequency: d.frequency.trim() || null,
    status: 'pendiente',
  })
  if (error) throw new Error(error.message)
}

/** Igual al listado (no-interconsulta) de `loadERDocs()` (index.html:5761-5786), aplanado a un renglón por examen. */
export async function cargarOrdenesExamen(enc: EncuentroDocumento): Promise<OrdenExamenItem[]> {
  const { data, error } = await sb.from('exam_orders').select('id,created_at,items').eq(docCol(enc), enc.id).order('created_at', { ascending: false })
  if (error) return []
  const out: OrdenExamenItem[] = []
  for (const o of (data as unknown as Array<{ id: string; created_at: string; items: unknown }>) || []) {
    const itemsArr = Array.isArray(o.items) ? (o.items as Array<{ name: string; category: string }>) : []
    for (const it of itemsArr) {
      if (it.category === 'interconsulta') continue
      out.push({ orderId: o.id, name: it.name, category: it.category as CategoriaExamen, createdAt: o.created_at })
    }
  }
  return out
}

/** Igual a `quickAddExam()` — la rama manual sin canasta ni catálogo (index.html:7591-7599). */
export async function agregarOrdenExamen(enc: EncuentroDocumento, name: string, category: CategoriaExamen): Promise<void> {
  const { orgId } = useEstadoStaff()
  const { error } = await sb.from('exam_orders').insert({
    organization_id: orgId.value || '',
    patient_id: enc.patientId,
    ...docLink(enc),
    professional_id: enc.professionalId,
    items: [{ name, category }] as unknown as Record<string, string>[],
  })
  if (error) throw new Error(error.message)
}

/** Igual a `loadScales()` de index.html:7676-7688. */
export async function cargarEscalas(enc: Encuentro): Promise<NursingScale[]> {
  const { data, error } = await sb.from('nursing_scales').select('*').eq(encCol(enc), enc.id).order('measured_at', { ascending: false })
  if (error) return []
  return (data as unknown as NursingScale[]) || []
}

/** Igual a `saveScale()` de index.html:7706-7713. */
export async function guardarEscala(enc: Encuentro, escala: TipoEscala, score: number, notes: string): Promise<void> {
  const { orgId } = useEstadoStaff()
  const riesgo = SCALE_INFO[escala].risk(score)
  const { error } = await sb.from('nursing_scales').insert({
    organization_id: orgId.value || '',
    patient_id: enc.patientId,
    ...encLink(enc),
    scale: escala,
    score,
    risk_level: riesgo.t,
    detail: { notes: notes.trim() || null } as unknown as Record<string, string | null>,
  })
  if (error) throw new Error(error.message)
}

/** Igual a `loadCatheters()` de index.html:7715-7723, sin filas retiradas (`removed_at`). */
export async function cargarCateteres(enc: Encuentro): Promise<NursingCatheter[]> {
  const { data, error } = await sb.from('nursing_catheters').select('*').eq(encCol(enc), enc.id).is('removed_at', null).order('installed_at', { ascending: false })
  if (error) return []
  return (data as unknown as NursingCatheter[]) || []
}

export interface DatosCateter {
  tipo: string
  ubicacion: string
  fecha: string
  hora: string
  notas: string
}

/** Igual a `saveCatheter()` de index.html:7765-7770. */
export async function agregarCateter(enc: Encuentro, d: DatosCateter): Promise<void> {
  const { orgId } = useEstadoStaff()
  const { error } = await sb.from('nursing_catheters').insert({
    organization_id: orgId.value || '',
    patient_id: enc.patientId,
    ...encLink(enc),
    catheter_type: d.tipo,
    location: d.ubicacion.trim() || null,
    installed_at: toISO(d.fecha, d.hora || '00:00'),
    notes: d.notas.trim() || null,
  })
  if (error) throw new Error(error.message)
}

/** Igual a `removeCatheter()` de index.html:7772: retiro por soft-delete (`removed_at`), no delete. */
export async function retirarCateter(id: string): Promise<void> {
  const { error } = await sb.from('nursing_catheters').update({ removed_at: new Date().toISOString() }).eq('id', id)
  if (error) throw new Error(error.message)
}

/** Igual a `loadEnfMeds()` de index.html:7602-7620, sin `status:'suspendido'`. */
export async function cargarMedicamentosEnfermeria(enc: Encuentro): Promise<MedicamentoEnfermeria[]> {
  const { data, error } = await sb
    .from('medication_orders')
    .select('*, professionals(name)')
    .eq(encCol(enc), enc.id)
    .neq('status', 'suspendido')
    .order('ordered_at', { ascending: false })
  if (error) return []
  return (data as unknown as MedicamentoEnfermeria[]) || []
}

/** Igual a `loadEnfExams()` de index.html:7623-7629, sin filtrar categoría (a diferencia de `cargarOrdenesExamen`). */
export async function cargarExamenesEnfermeria(enc: Encuentro): Promise<OrdenExamenItem[]> {
  const { data, error } = await sb.from('exam_orders').select('id,created_at,items').eq(encCol(enc), enc.id).order('created_at', { ascending: false })
  if (error) return []
  const out: OrdenExamenItem[] = []
  for (const o of (data as unknown as Array<{ id: string; created_at: string; items: unknown }>) || []) {
    const itemsArr = Array.isArray(o.items) ? (o.items as Array<{ name: string; category: string }>) : []
    for (const it of itemsArr) out.push({ orderId: o.id, name: it.name, category: it.category as CategoriaExamen, createdAt: o.created_at })
  }
  return out
}

export interface ResultadoEjecutarMedicamento {
  ok: boolean
  mensaje?: string
  esError?: boolean
}

/**
 * Igual a `setMedStatus()` de index.html:7775-7801: al administrar, valida el
 * cargo a la cuenta vía RPC `validar_cargo_de` — si falla o queda pendiente,
 * el medicamento ya quedó administrado pero se avisa igual (nunca en silencio,
 * mismo patrón de riesgo que `cargar_a_cuenta`, T4.urg.6). `esError` distingue
 * el toast de error (RPC falló / cargo pendiente) del toast informativo normal
 * ("Ojo: no había un cargo pendiente que validar" **no** es un error).
 */
export async function ejecutarMedicamento(id: string, status: 'administrado' | 'pendiente'): Promise<ResultadoEjecutarMedicamento> {
  const { user } = useEstadoStaff()
  const payload =
    status === 'administrado'
      ? { status, administered_at: new Date().toISOString(), administered_by: user.value?.id || null }
      : { status, administered_at: null, administered_by: null }
  const { error } = await sb.from('medication_orders').update(payload).eq('id', id)
  if (error) return { ok: false, mensaje: 'Error: ' + error.message, esError: true }

  if (status !== 'administrado') return { ok: true }

  const { data: m } = await sb.from('medication_orders').select('medication,patient_id').eq('id', id).maybeSingle()
  if (!m) return { ok: true }
  const { data: v, error: ev } = await sb.rpc('validar_cargo_de', { p_tipo: 'medicamento', p_patient: m.patient_id, p_descripcion: m.medication })
  if (ev) return { ok: true, mensaje: 'Se administró, pero no se pudo validar el cargo: ' + ev.message, esError: true }
  const resultado = v as unknown as { ok?: boolean; error?: string; validados?: number } | null
  if (resultado && resultado.ok === false) return { ok: true, mensaje: 'Se administró, pero el cargo quedó pendiente: ' + resultado.error, esError: true }
  const validados = (resultado && resultado.validados) || 0
  return { ok: true, mensaje: validados > 0 ? '✓ Administrado y cargado a la cuenta' : '✓ Administrado. Ojo: no había un cargo pendiente que validar.' }
}

/**
 * Igual al fetch compartido por `printERSummary()`/`printAltaCompletaER()`
 * (index.html:7041-7047 y :7077-7083). **No** trae `discharge_instructions`:
 * es una columna de `er_visits` que el original nunca llega a completar —
 * `saveDischarge()` (index.html:7848-7853) está definida y exportada a
 * `window`, pero ningún botón la llama y lee un `#ev-discharge` que no existe
 * en ningún `innerHTML` del archivo (bug preexistente, código muerto). En la
 * práctica esa columna es siempre `null`, así que las "indicaciones al alta"
 * impresas salen enteras de `clinical_notes` (`kind:'indicaciones_alta'`) —
 * igual a como se ve hoy en producción, aunque el original arrastre la
 * columna muerta en el `select`.
 */
export async function cargarDatosImpresionER(erVisitId: string): Promise<DatosImpresionER | null> {
  const [{ data: v }, { data: vitales }, { data: medicamentos }, { data: rx }, { data: notas }] = await Promise.all([
    sb.from('er_visits').select('*, patients(name,birthdate,document), professionals(name,specialty,license)').eq('id', erVisitId).maybeSingle(),
    sb.from('vital_signs').select('*').eq('er_visit_id', erVisitId).order('measured_at', { ascending: true }),
    sb.from('medication_orders').select('*').eq('er_visit_id', erVisitId).order('ordered_at', { ascending: true }),
    sb.from('prescriptions').select('items').eq('er_visit_id', erVisitId).order('created_at', { ascending: true }),
    sb.from('clinical_notes').select('*, professionals(name)').eq('er_visit_id', erVisitId).order('created_at', { ascending: true }),
  ])
  if (!v) return null
  const recetaItems = ((rx as unknown as Array<{ items: unknown }>) || []).flatMap((r) => (Array.isArray(r.items) ? (r.items as ItemReceta[]) : []))
  return {
    visita: v as unknown as DatosImpresionER['visita'],
    vitales: (vitales as unknown as VitalSign[]) || [],
    medicamentos: (medicamentos as unknown as MedicationOrder[]) || [],
    notas: (notas as unknown as NotaClinica[]) || [],
    recetaItems,
  }
}

export interface PlantillaNota {
  id: string
  name: string
  content: string
}

/** Igual a `loadNoteTemplates(kind)` de index.html:6899-6907 — son de cada profesional (la base filtra por `owner_id`). */
export async function cargarPlantillasNota(kind: TipoNota): Promise<PlantillaNota[]> {
  const { data, error } = await sb.from('note_templates').select('id,name,content').eq('kind', kind).order('created_at', { ascending: false })
  if (error) return []
  return (data as PlantillaNota[]) || []
}

/** Igual a `saveNoteTemplate(kind)`. */
export async function guardarPlantillaNota(kind: TipoNota, name: string, content: string): Promise<void> {
  const { orgId } = useEstadoStaff()
  const { error } = await sb.from('note_templates').insert({ organization_id: orgId.value || '', kind, name, content })
  if (error) throw new Error(error.message)
}

export async function eliminarPlantillaNota(id: string): Promise<void> {
  const { error } = await sb.from('note_templates').delete().eq('id', id)
  if (error) throw new Error(error.message)
}
