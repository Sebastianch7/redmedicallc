/** Los 21 botones del riel de `.adm-sidebar` (index.html:1620-1641), en el mismo orden. */
export type AdmTabId =
  | 'inicio'
  | 'cuentas'
  | 'usuarios'
  | 'finanzas'
  | 'pagos'
  | 'cobros'
  | 'diario'
  | 'suspensiones'
  | 'pacientes'
  | 'portal'
  | 'crecer'
  | 'marketing'
  | 'metas'
  | 'kpis'
  | 'rendimiento'
  | 'precios'
  | 'listo'
  | 'farmacia'
  | 'inventario'
  | 'confirmar'
  | 'auditoria'
  /** No es uno de los 21 del original — funcionalidad nueva, ver `PLAN_WHATSAPP_META.md` §8. */
  | 'avisos'
  /** Funcionalidad nueva (2026-10-09): estadístico mensual por CIE-10, ver supabase/_respaldo_reporte_estadistico. */
  | 'estadistica'
  /** Funcionalidad nueva (2026-10-09): rangos de referencia de laboratorio, ver supabase/_respaldo_examenes. */
  | 'rangos'

export interface RangoFechas {
  desde: string
  hasta: string
}

export interface BarRow {
  label: string
  value: number
  color?: string
}

export interface AppointmentRawInicio {
  starts_at: string
  status: string
  patient_id: string | null
  professional_id: string | null
  professionals?: { name: string | null } | null
}

export interface CashMovementRawInicio {
  kind: 'ingreso' | 'egreso'
  amount_usd: number | null
  amount: number | null
}

export interface KpisInicio {
  pacientesRegistrados: number
  citasPeriodo: number
  atendidas: number
  noshow: number
  pctAtencion: number
  pctNoShow: number
  pacientesAtendidos: number
  pacNuevos: number
  pacRecurrentes: number
  consultas: number
  enUrgencia: number
  hospitalizados: number
  ingresos: number
  egresos: number
  ingresosNetos: number
}

export interface DatosInicio {
  kpis: KpisInicio
  statusRows: BarRow[]
  profRows: BarRow[]
  dayRows: BarRow[]
  hourRows: BarRow[]
}

/** Igual a `price_list` — `PRECIO_CATS` de index.html:9421-9423. */
export interface PriceItem {
  id: string
  name: string
  category: string
  code: string | null
  price: number
  currency: string
  active: boolean
}

export interface FilaImportPrecio {
  name: string
  price: number
  category: string
  code: string | null
}

export interface ResultadoParsePrecios {
  filas: FilaImportPrecio[]
  errores: string[]
}

/** Igual a `inventory`. */
export interface InventoryItem {
  id: string
  name: string
  category: string | null
  unit: string | null
  quantity: number
  min_quantity: number
  notes: string | null
}

/** Igual a `F_EST` de index.html:10247-10252. */
export type EstadoLote = 'vencido' | 'por_vencer' | 'ok' | 'sin_fecha'

export interface LoteFarmacia {
  lote: string
  vencimiento: string | null
  cantidad: number
  estado: EstadoLote
}

/** Igual a la forma de `articulos[]` que devuelve el RPC `farmacia_estado`. */
export interface ArticuloFarmacia {
  id: string
  nombre: string
  presentacion: string | null
  categoria: string | null
  unidad: string | null
  total: number
  minimo: number
  bajo_minimo: boolean
  lotes: LoteFarmacia[]
}

export interface ResumenFarmacia {
  articulos: number
  bajo_minimo: number
  por_vencer: number
  vencidos: number
}

export interface EstadoFarmacia {
  resumen: ResumenFarmacia
  articulos: ArticuloFarmacia[]
}

export interface ResultadoFarmaciaRpc {
  ok: boolean
  error?: string
  lotes?: Array<{ lote: string; cantidad: number }>
}

/** Igual a `cash_movements` — usado por "Finanzas"/"Diario" (caja). */
export interface CashMovement {
  id: string
  kind: 'ingreso' | 'egreso'
  amount: number
  amount_usd: number | null
  currency: string
  exchange_rate: number | null
  pay_method: string | null
  concept: string | null
  category: string | null
  moved_at: string
  patient_id: string | null
  professional_id: string | null
  patients?: { name: string } | null
  professionals?: { name: string } | null
}

export interface DatosFinanzas {
  ingresos: number
  egresos: number
  neto: number
  movimientos: CashMovement[]
  catRows: BarRow[]
  catEgRows: BarRow[]
}

export interface DatosCajaMovimiento {
  kind: 'ingreso' | 'egreso'
  amount: number
  currency: 'USD' | 'VES'
  exchangeRate: number | null
  amountUsd: number
  payMethod: string | null
  concept: string | null
  category: string | null
  movedAt: string
  patientId: string | null
  professionalId: string | null
}

/** Igual al `select` de `todayAppts` en `loadAdmin()`, index.html:9196. */
export interface AppointmentRawDiario {
  starts_at: string
  status: string
  professionals?: { name: string | null } | null
  patients?: { name: string | null } | null
}

export interface DatosDiario {
  citasHoy: number
  atendidasHoy: number
  agendadasConfirmadas: number
  noShowHoy: number
  statusRows: BarRow[]
}

/** Igual a `cuentas_cobro` — "Adónde paga el paciente" (index.html:8954-9048). */
export interface CuentaCobro {
  id: string
  metodo: string
  moneda: string
  activa: boolean
  datos: Record<string, string>
  instrucciones: string | null
}

export interface DatosCuentaCobro {
  metodo: string
  moneda: string
  datos: Record<string, string>
  instrucciones: string | null
}

/** Igual a `pagos` — "Pagos por verificar" (index.html:8858-8940). */
export interface CuentaCobroResumenPago {
  metodo: string
  datos: Record<string, string>
  moneda: string
  /** 'clinica' la verifica la clínica; 'redmedica' (membresías, mensualidad) la verifica la plataforma. */
  titular?: string
}

export interface PagoAppointment {
  starts_at: string | null
  reason: string | null
  patients?: { name: string } | null
}

export interface Pago {
  id: string
  estado: string
  concepto?: string
  /** Lo que se debe, calculado por el servidor (en `moneda`). */
  monto: number
  moneda?: string
  /** Lo que escribió quien pagó (pago manual). */
  monto_declarado?: number | null
  tasa?: number | null
  tasa_fecha?: string | null
  comprobante_url?: string | null
  referencia: string | null
  motivo_rechazo: string | null
  created_at: string
  cuentas_cobro: CuentaCobroResumenPago | null
  appointments: PagoAppointment | null
}

export interface ResultadoPagoRpc {
  ok: boolean
  error?: string
}

/**
 * "Dos firmas" — igual a `loadPortalLinks()`/`acuerdoAbrir()`/`consAbrir()`
 * de index.html:9768-10016. El acuerdo institucional (una sola vez) y el
 * consentimiento del paciente (uno por persona, por institución) son
 * requisitos independientes: `patient_link_decidir` bloquea si falta
 * cualquiera de los dos, con un flag distinto para cada caso.
 */
export interface AcuerdoDatos {
  firmado: boolean
  version: string | null
  fecha: string | null
  firmante: string | null
  cargo: string | null
  documento: string | null
}

export type EstadoPatientLink = 'pendiente' | 'activo' | 'revocado'

export interface PatientLinkRaw {
  id: string
  status: string
  history_access: boolean
  requested_at: string
  patient_accounts: { full_name: string | null; document: string | null; email: string | null; phone: string | null } | null
  patients: { name: string | null; document: string | null } | null
}

export interface ConsentimientoVigente {
  patient_link_id: string
  version: string
  alcance: string
  medio: string
  fecha_firma: string
  firmado_por: string
}

export interface DatosPortal {
  links: PatientLinkRaw[]
  acuerdo: AcuerdoDatos
  firmas: Record<string, ConsentimientoVigente>
}

export interface ResultadoPortalRpc {
  ok: boolean
  error?: string
  faltaAcuerdo?: boolean
  faltaConsentimiento?: boolean
}

export interface DatosAcuerdo {
  version: string
  fecha: string
  firmante: string
  cargo: string | null
  documento: string | null
}

export interface DatosConsentimiento {
  linkId: string
  version: string
  fecha: string
  medio: string
  firmante: string
  alcance: string
  parentesco: string | null
  documento: string | null
}

/** "¿Listos para atender?" — igual a `loadListo()` de index.html:9349-9412. */
export interface PuntoClinicaLista {
  titulo: string
  detalle: string
  listo: boolean
  critico: boolean
  donde: string | null
}

export interface ClinicaListaResultado {
  ok: boolean
  error?: string
  puntos: PuntoClinicaLista[]
}

export interface SemaforoClinicaLista {
  t: string
  d: string
  c: string
  bg: string
  borde: string
}

export interface ClasificacionClinicaLista {
  faltanCriticos: PuntoClinicaLista[]
  faltanMenores: PuntoClinicaLista[]
  listos: PuntoClinicaLista[]
  semaforo: SemaforoClinicaLista
}

/** Fila de `notificaciones_salientes` — ver `PLAN_WHATSAPP_META.md`. */
export interface AvisoSaliente {
  id: string
  plantilla: string
  variables: Record<string, string>
  telefono_destino: string | null
  destinatario_tipo: string | null
  destinatario_id: string | null
  /** Teléfono que tiene HOY el paciente (puede haber cambiado desde que se encoló el aviso). */
  telefono_actual?: string | null
  estado: 'pendiente' | 'enviando' | 'enviado' | 'fallido' | 'manual'
  estado_entrega: string | null
  error: string | null
  intentos: number
  created_at: string
  enviado_at: string | null
}

/**
 * Fila de `whatsapp_mensajes_entrantes` — respuestas del paciente por
 * WhatsApp, incluidos los botones de respuesta rápida de las plantillas
 * (ej. "Confirmo asistencia"/"Necesito cancelar" de `recordatorio_cita`).
 * Solo registro para que el staff lo revise y decida — no dispara ninguna
 * acción sola sobre la cita (decisión explícita, ver `PLAN_WHATSAPP_META.md` §2.4).
 */
export interface MensajeEntranteWhatsapp {
  id: string
  telefono_origen: string
  texto: string | null
  patient_id: string | null
  leido: boolean
  created_at: string
}

/** Respuesta de `reporte_estadistico` (supabase/_respaldo_reporte_estadistico/2026-10-09). */
export interface ReporteEstadistico {
  periodo: { desde: string; hasta: string; zona_horaria: string }
  clinica: string
  generado_at: string
  resumen: {
    atenciones: number
    pacientes: number
    por_origen: Partial<Record<'consulta' | 'urgencia' | 'hospitalizacion', number>>
    con_diagnostico_codificado: number
    por_sexo: Partial<Record<'M' | 'F' | 'S', number>>
  }
  tramos: string[]
  por_diagnostico: Array<{
    codigo: string
    descripcion: string
    sistema: 'CIE-10' | 'SNOMED-CT'
    total: number
    como_principal: number
    hombres: number
    mujeres: number
    sexo_sin_dato: number
    por_tramo: Record<string, number>
  }>
  por_capitulo: Array<{ capitulo: string; total: number }>
  por_tramo_sexo: Array<{ tramo: string; hombres: number; mujeres: number; sin_dato: number; total: number }>
  por_prevision: Array<{ prevision: string; atenciones: number; pacientes: number }>
  por_profesional: Array<{ profesional: string; atenciones: number; codificadas: number }>
}

/** Fila de `rangos_referencia` (organization_id null = orientativo global de RedMédica). */
export interface RangoReferencia {
  id: string
  organization_id: string | null
  analito: string
  unidad: string | null
  sexo: 'M' | 'F' | null
  edad_min: number
  edad_max: number
  ref_min: number | null
  ref_max: number | null
  nota: string | null
}
