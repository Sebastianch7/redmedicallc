import { sb } from '../../core/supabase'
import { useEstadoStaff } from '../../core/estado'
import { ymd } from '../agenda/fechaCalendario'
import { calcularDiario, calcularFinanzas, calcularInicio } from './helpers'
import type {
  AcuerdoDatos,
  ArticuloFarmacia,
  AppointmentRawDiario,
  AppointmentRawInicio,
  AvisoSaliente,
  CashMovement,
  CashMovementRawInicio,
  ClinicaListaResultado,
  ConsentimientoVigente,
  CuentaCobro,
  DatosAcuerdo,
  DatosCajaMovimiento,
  DatosConsentimiento,
  DatosCuentaCobro,
  DatosDiario,
  DatosFinanzas,
  DatosInicio,
  DatosPortal,
  EstadoFarmacia,
  EstadoPatientLink,
  FilaImportPrecio,
  InventoryItem,
  MensajeEntranteWhatsapp,
  Pago,
  PatientLinkRaw,
  PriceItem,
  RangoFechas,
  ResultadoFarmaciaRpc,
  ResultadoPagoRpc,
  ResultadoPortalRpc,
  ResumenFarmacia,
  ReporteEstadistico,
  RangoReferencia,
} from './types'
import { calcularAnalitica, type CitaAnalitica, type DatosAnalitica, type PacienteAnalitica } from './analitica'

/**
 * Igual a las consultas de la pestaña "Inicio" dentro de `loadAdmin()`
 * (index.html:9143-9234) — el resto de las pestañas de esa misma función
 * (`admp-finanzas`, `admp-diario`, `admp-suspensiones`, `admp-pacientes`,
 * `admp-crecer`, `admp-marketing`) quedan para cuando les toque su propia
 * tarea; reusan varios de estos mismos datos en el original (una sola
 * llamada a `loadAdmin()` llena todas las pestañas a la vez), pero acá se
 * pide solo lo que "Inicio" necesita para no traer de más.
 */
export async function cargarDatosInicio(rango: RangoFechas): Promise<DatosInicio> {
  const fromISO = new Date(rango.desde + 'T00:00:00').toISOString()
  const toISO = new Date(rango.hasta + 'T23:59:59.999').toISOString()

  const [{ count: patCount }, { count: erNow }, { count: hospNow }, { count: consCount }] = await Promise.all([
    sb.from('patients').select('*', { count: 'exact', head: true }),
    sb.from('er_visits').select('*', { count: 'exact', head: true }).neq('status', 'finalizado'),
    sb.from('admissions').select('*', { count: 'exact', head: true }).eq('status', 'activo'),
    sb.from('consultations').select('*', { count: 'exact', head: true }).gte('consulted_at', fromISO).lte('consulted_at', toISO),
  ])

  const { data: appts } = await sb.from('appointments').select('starts_at,status,patient_id,professional_id, professionals(name)').gte('starts_at', fromISO).lte('starts_at', toISO)
  const { data: allAppts } = await sb.from('appointments').select('patient_id,starts_at')
  const { data: cash } = await sb.from('cash_movements').select('kind,amount_usd,amount').gte('moved_at', rango.desde).lte('moved_at', rango.hasta)

  return calcularInicio((appts as unknown as AppointmentRawInicio[]) || [], (allAppts as unknown as Array<{ patient_id: string | null; starts_at: string }>) || [], (cash as unknown as CashMovementRawInicio[]) || [], rango, {
    patCount: patCount || 0,
    erNow: erNow || 0,
    hospNow: hospNow || 0,
    consCount: consCount || 0,
  })
}

/* ============================================================
   PRECIOS — igual a `loadPrecios()`/`precioGuardar()`/`precioActivar()`/
   `preciosGuardarLote()`/`preciosExportar()` de index.html:9425-9623.
   ============================================================ */
export async function cargarPrecios(): Promise<PriceItem[]> {
  const { data, error } = await sb.from('price_list').select('*').order('category').order('name')
  if (error) return []
  return (data as unknown as PriceItem[]) || []
}

export interface DatosPrecio {
  name: string
  category: string
  code: string | null
  price: number
  currency: string
}

/** Igual a `precioGuardar()` de index.html:9508-9521. */
export async function guardarPrecio(id: string | null, d: DatosPrecio): Promise<void> {
  const { orgId } = useEstadoStaff()
  const payload = { organization_id: orgId.value || '', name: d.name, category: d.category, code: d.code, price: d.price, currency: d.currency, active: true }
  const { error } = id ? await sb.from('price_list').update(payload).eq('id', id) : await sb.from('price_list').insert(payload)
  if (error) throw new Error(error.message)
}

/** Igual a `precioActivar()` de index.html:9523-9528. */
export async function activarPrecio(id: string, activar: boolean): Promise<void> {
  const { error } = await sb.from('price_list').update({ active: activar }).eq('id', id)
  if (error) throw new Error(error.message)
}

/** Igual a `preciosGuardarLote()` de index.html:9598-9610. */
export async function importarPreciosLote(filas: FilaImportPrecio[], moneda: string): Promise<void> {
  const { orgId } = useEstadoStaff()
  const payload = filas.map((f) => ({ organization_id: orgId.value || '', name: f.name, price: f.price, category: f.category, code: f.code, currency: moneda, active: true }))
  const { error } = await sb.from('price_list').insert(payload)
  if (error) throw new Error(error.message)
}

/* ============================================================
   INVENTARIO — igual a `loadInventory()`/`saveInv()`/`adjustInv()`/
   `deleteInv()` de index.html:10216-10439. Compartido con Farmacia: el
   botón "+ Nuevo artículo" de esa pestaña abre el mismo modal
   (`openInventoryItem(null)`).
   ============================================================ */
export async function cargarInventario(): Promise<InventoryItem[]> {
  const { data, error } = await sb.from('inventory').select('*').order('name')
  if (error) return []
  return (data as unknown as InventoryItem[]) || []
}

export interface DatosInventario {
  name: string
  category: string | null
  unit: string | null
  quantity: number
  minQuantity: number
  notes: string | null
}

/** Igual a `saveInv()` de index.html:10429-10437. */
export async function guardarInventario(id: string | null, d: DatosInventario): Promise<void> {
  const { orgId } = useEstadoStaff()
  const payload = { organization_id: orgId.value || '', name: d.name, category: d.category, unit: d.unit, quantity: d.quantity, min_quantity: d.minQuantity, notes: d.notes, updated_at: new Date().toISOString() }
  const { error } = id ? await sb.from('inventory').update(payload).eq('id', id) : await sb.from('inventory').insert(payload)
  if (error) throw new Error(error.message)
}

/** Igual a `adjustInv()` de index.html:10394-10400. */
export async function ajustarInventario(id: string, delta: number): Promise<void> {
  const { data } = await sb.from('inventory').select('quantity').eq('id', id).single()
  if (!data) return
  const q = Math.max(0, Number(data.quantity) + delta)
  const { error } = await sb.from('inventory').update({ quantity: q, updated_at: new Date().toISOString() }).eq('id', id)
  if (error) throw new Error(error.message)
}

/** Igual a `deleteInv()` de index.html:10438 (el `confirm()` lo pide el componente). */
export async function eliminarInventario(id: string): Promise<void> {
  const { error } = await sb.from('inventory').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/* ============================================================
   FARMACIA — lotes y vencimiento. Igual a `loadFarmacia()`/`farmaIngreso()`/
   `farmaEntrega()` de index.html:10254-10392. El FEFO ("sale primero el
   lote que vence antes") lo decide el RPC `farmacia_dispensar` del lado del
   servidor — acá solo se manda la cantidad, igual que el original, nunca se
   elige el lote desde el cliente.
   ============================================================ */
export async function cargarFarmacia(): Promise<EstadoFarmacia | null> {
  const { data, error } = await sb.rpc('farmacia_estado', { p_dias_alerta: 90 })
  if (error) return null
  const f = data as unknown as { ok?: boolean; error?: string; resumen?: ResumenFarmacia; articulos?: ArticuloFarmacia[] } | null
  if (!f || f.ok === false) return null
  return { resumen: f.resumen || { articulos: 0, bajo_minimo: 0, por_vencer: 0, vencidos: 0 }, articulos: f.articulos || [] }
}

export interface DatosIngresoFarmacia {
  lote: string
  vencimiento: string | null
  cantidad: number
  costo: number | null
  proveedor: string | null
}

/** Igual al `sb.rpc('farmacia_ingresar', ...)` de `farmaIngreso()`, index.html:10345-10350. */
export async function ingresarFarmacia(inventoryId: string, d: DatosIngresoFarmacia): Promise<ResultadoFarmaciaRpc> {
  const { data, error } = await sb.rpc('farmacia_ingresar', {
    p_inventory: inventoryId,
    p_lote: d.lote,
    // El RPC no declara `p_vencimiento` opcional (sin default), pero sí acepta NULL —
    // igual que el original (`p_vencimiento:$('fi-venc').value||null`); el tipo generado
    // solo omite el `| null` porque Postgres no lo expresa a nivel de Args.
    p_vencimiento: (d.vencimiento || null) as unknown as string,
    p_cantidad: d.cantidad,
    p_costo: d.costo ?? undefined,
    p_proveedor: d.proveedor ?? undefined,
  })
  if (error) return { ok: false, error: error.message }
  return (data as unknown as ResultadoFarmaciaRpc) || { ok: false, error: 'No se pudo registrar.' }
}

/** Igual al lookup de `farmaEntrega()`, index.html:10378-10381. */
export async function buscarPacientePorDocumento(doc: string): Promise<string | null> {
  const { data } = await sb.from('patients').select('id').eq('document', doc).maybeSingle()
  return data?.id || null
}

export interface DatosEntregaFarmacia {
  cantidad: number
  patientId: string | null
  motivo: string | null
}

/** Igual al `sb.rpc('farmacia_dispensar', ...)` de `farmaEntrega()`, index.html:10383-10385. */
export async function entregarFarmacia(inventoryId: string, d: DatosEntregaFarmacia): Promise<ResultadoFarmaciaRpc> {
  const { data, error } = await sb.rpc('farmacia_dispensar', {
    p_inventory: inventoryId,
    p_cantidad: d.cantidad,
    p_patient: d.patientId ?? undefined,
    p_prescription: undefined,
    p_motivo: d.motivo ?? undefined,
  })
  if (error) return { ok: false, error: error.message }
  return (data as unknown as ResultadoFarmaciaRpc) || { ok: false, error: 'No se pudo entregar.' }
}

/* ============================================================
   FINANZAS / DIARIO / CAJA — igual a la parte de `loadAdmin()` de
   index.html:9183-9187, :9236-9261 y a `openCajaAdd()`/`saveCaja()`/
   `deleteCaja()` (index.html:10629-10696). A diferencia del original (una
   sola llamada llena todas las pestañas), acá cada pestaña pide sus propios
   datos cuando se monta o cuando cambia el rango de fecha — mismo patrón ya
   usado en "Inicio" (T4.adm.1).
   ============================================================ */

/** Igual al `select` de `cash` en `loadAdmin()`, index.html:9183. */
export async function cargarFinanzas(rango: RangoFechas): Promise<DatosFinanzas> {
  const { data, error } = await sb.from('cash_movements').select('*, patients(name), professionals(name)').gte('moved_at', rango.desde).lte('moved_at', rango.hasta).order('moved_at', { ascending: false })
  if (error) return { ingresos: 0, egresos: 0, neto: 0, movimientos: [], catRows: [], catEgRows: [] }
  return calcularFinanzas((data as unknown as CashMovement[]) || [])
}

/** Igual al `select` de `todayAppts` en `loadAdmin()`, index.html:9196. Siempre "hoy", no usa el rango del toolbar. */
export async function cargarDiario(): Promise<{ datos: DatosDiario; citas: AppointmentRawDiario[] }> {
  const hoy = ymd(new Date())
  const fromISO = new Date(hoy + 'T00:00:00').toISOString()
  const toISO = new Date(hoy + 'T23:59:59.999').toISOString()
  const { data } = await sb.from('appointments').select('starts_at,status, professionals(name), patients(name)').gte('starts_at', fromISO).lte('starts_at', toISO).order('starts_at')
  const citas = (data as unknown as AppointmentRawDiario[]) || []
  return { datos: calcularDiario(citas), citas }
}

/** Igual a `saveCaja()` de index.html:10672-10688 (sin el update de la tasa de la org, ver `actualizarTasaOrg`). */
export async function guardarMovimientoCaja(d: DatosCajaMovimiento): Promise<void> {
  const { orgId } = useEstadoStaff()
  const { error } = await sb.from('cash_movements').insert({
    organization_id: orgId.value || '',
    kind: d.kind,
    amount: d.amount,
    currency: d.currency,
    exchange_rate: d.exchangeRate,
    amount_usd: d.amountUsd,
    pay_method: d.payMethod,
    concept: d.concept,
    category: d.category,
    moved_at: d.movedAt,
    patient_id: d.patientId,
    professional_id: d.professionalId,
  })
  if (error) throw new Error(error.message)
}

/** Igual a la línea `if(rate && state.org...) sb.from('organizations').update(...)` de index.html:10686. */
export async function actualizarTasaOrg(orgId: string, rate: number): Promise<void> {
  await sb.from('organizations').update({ usd_rate: rate }).eq('id', orgId)
}

/** Igual a `deleteCaja()` de index.html:10690-10695 (el `confirm()` lo pide el componente). */
export async function eliminarMovimientoCaja(id: string): Promise<void> {
  const { error } = await sb.from('cash_movements').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/* ============================================================
   CUENTAS DE COBRO — "Adónde paga el paciente", igual a
   `cargarCuentasCobro()`/`guardarCuentaCobro()`/`alternarCuentaCobro()`
   de index.html:9000-9048.
   ============================================================ */
export async function cargarCuentasCobro(orgId: string): Promise<CuentaCobro[]> {
  const { data, error } = await sb.from('cuentas_cobro').select('*').eq('organization_id', orgId).order('metodo')
  if (error) return []
  return (data as unknown as CuentaCobro[]) || []
}

/** Igual a `guardarCuentaCobro()` de index.html:9022-9041 (`titular:'clinica'` siempre — no hay cuentas "del paciente" en este flujo). */
export async function guardarCuentaCobro(d: DatosCuentaCobro): Promise<void> {
  const { orgId } = useEstadoStaff()
  const { error } = await sb.from('cuentas_cobro').insert({ titular: 'clinica', organization_id: orgId.value, metodo: d.metodo, datos: d.datos, moneda: d.moneda, instrucciones: d.instrucciones })
  if (error) throw new Error(error.message)
}

/** Igual a `alternarCuentaCobro()` de index.html:9043-9047. */
export async function alternarCuentaCobro(id: string, activar: boolean): Promise<void> {
  const { error } = await sb.from('cuentas_cobro').update({ activa: activar }).eq('id', id)
  if (error) throw new Error(error.message)
}

/* ============================================================
   PAGOS POR VERIFICAR — igual a `refrescarCampanaPagos()`/`openPagos()`/
   `cargarPagos()`/`decidirPago()` de index.html:8862-8940 y :9050-9063.
   Zelle/Binance/Pago Móvil no avisan solos: alguien de la clínica compara
   la referencia contra su cuenta y decide.
   ============================================================ */

/** Igual al `sb.rpc('pagos_pendientes')` de `refrescarCampanaPagos()`, index.html:8871. */
export async function contarPagosPendientes(): Promise<number> {
  const { data, error } = await sb.rpc('pagos_pendientes')
  return error ? 0 : (data as number) || 0
}

/** Igual al `select` de `cargarPagos()`, index.html:8899-8902. */
export async function cargarPagos(orgId: string): Promise<Pago[]> {
  const { data, error } = await sb
    .from('pagos')
    .select('*, cuentas_cobro(metodo,datos,moneda,titular), appointments(starts_at,reason,patients(name))')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false })
    .limit(60)
  if (error) return []
  return (data as unknown as Pago[]) || []
}

/** Igual al `sb.rpc('pago_decidir', ...)` de `decidirPago()`, index.html:9058. */
export async function decidirPagoRpc(id: string, confirmar: boolean, motivo: string | null): Promise<ResultadoPagoRpc> {
  const { data, error } = await sb.rpc('pago_decidir', { p_pago: id, p_confirmar: confirmar, p_motivo: motivo ?? undefined })
  if (error) return { ok: false, error: error.message }
  return (data as unknown as ResultadoPagoRpc) || { ok: false, error: 'No se pudo registrar' }
}

/* ============================================================
   ACCESOS AL PORTAL — "Dos firmas": el acuerdo institucional (una sola
   vez) y el consentimiento del paciente (uno por persona) son requisitos
   independientes. Igual a `loadPortalLinks()`/`decidirPortal()`/
   `acuerdoAbrir()`/`acuerdoGuardar()`/`acuerdoRevocar()`/`consAbrir()`/
   `consGuardar()` de index.html:9768-10016.
   ============================================================ */

const ACUERDO_VACIO: AcuerdoDatos = { firmado: false, version: null, fecha: null, firmante: null, cargo: null, documento: null }

/** Igual al `Promise.all` de `loadPortalLinks()`, index.html:9772-9780. */
export async function cargarPortal(): Promise<DatosPortal> {
  const [{ data, error }, acu, cons] = await Promise.all([
    sb.from('patient_links').select('*, patient_accounts(full_name,document,email,phone), patients(name,document)').order('requested_at', { ascending: false }),
    sb.rpc('estado_acuerdo_datos'),
    sb.from('consentimientos_paciente').select('patient_link_id,version,alcance,medio,fecha_firma,firmado_por').eq('vigente', true),
  ])
  if (error) return { links: [], acuerdo: ACUERDO_VACIO, firmas: {} }
  const firmas: Record<string, ConsentimientoVigente> = {}
  ;((cons.data as unknown as ConsentimientoVigente[]) || []).forEach((c) => {
    firmas[c.patient_link_id] = c
  })
  return { links: (data as unknown as PatientLinkRaw[]) || [], acuerdo: (acu.data as unknown as AcuerdoDatos) || ACUERDO_VACIO, firmas }
}

/** Igual a `decidirPortal()` de index.html:9888-9902 — los dos flags de bloqueo son independientes. */
export async function decidirPortalRpc(id: string, status: EstadoPatientLink, historial: boolean): Promise<ResultadoPortalRpc> {
  const { data, error } = await sb.rpc('patient_link_decidir', { p_link: id, p_status: status, p_history: !!historial })
  if (error) return { ok: false, error: error.message }
  const d = data as unknown as { ok?: boolean; error?: string; falta_acuerdo?: boolean; falta_consentimiento?: boolean } | null
  if (!d || d.ok === false) return { ok: false, error: d?.error || 'No se pudo guardar', faltaAcuerdo: d?.falta_acuerdo, faltaConsentimiento: d?.falta_consentimiento }
  return { ok: true }
}

/** Igual a `acuerdoGuardar()` de index.html:9947-9956. */
export async function registrarAcuerdoDatos(d: DatosAcuerdo): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await sb.rpc('registrar_acuerdo_datos', { p_version: d.version, p_fecha: d.fecha, p_firmante: d.firmante, p_cargo: d.cargo ?? undefined, p_documento: d.documento ?? undefined })
  if (error) return { ok: false, error: error.message }
  const r = data as unknown as { ok?: boolean; error?: string } | null
  if (r && r.ok === false) return { ok: false, error: r.error }
  return { ok: true }
}

/** Igual a `acuerdoRevocar()` de index.html:9959-9966. */
export async function revocarAcuerdoDatos(motivo: string): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await sb.rpc('revocar_acuerdo_datos', { p_motivo: motivo || 'Sin motivo indicado' })
  if (error) return { ok: false, error: error.message }
  const r = data as unknown as { ok?: boolean; error?: string } | null
  if (r && r.ok === false) return { ok: false, error: r.error }
  return { ok: true }
}

/** Igual a `refreshPortalBadge()` de index.html:10019-10025 (badge de la pestaña, independiente de tenerla abierta). */
export async function contarPendientesPortal(): Promise<number> {
  const { count } = await sb.from('patient_links').select('id', { count: 'exact', head: true }).eq('status', 'pendiente')
  return count || 0
}

/** Igual a `consGuardar()` de index.html:10005-10015. */
export async function registrarConsentimiento(d: DatosConsentimiento): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await sb.rpc('registrar_consentimiento', {
    p_link: d.linkId,
    p_version: d.version,
    p_fecha: d.fecha,
    p_medio: d.medio,
    p_firmante: d.firmante,
    p_alcance: d.alcance,
    p_parentesco: d.parentesco ?? undefined,
    p_documento: d.documento ?? undefined,
  })
  if (error) return { ok: false, error: error.message }
  const r = data as unknown as { ok?: boolean; error?: string } | null
  if (r && r.ok === false) return { ok: false, error: r.error }
  return { ok: true }
}

/* ============================================================
   ¿LISTOS PARA ATENDER? — igual a `loadListo()` de index.html:9349-9412.
   ============================================================ */
export async function verificarClinicaLista(): Promise<ClinicaListaResultado> {
  const { data, error } = await sb.rpc('clinica_lista')
  if (error) return { ok: false, error: error.message, puntos: [] }
  const d = data as unknown as { ok?: boolean; error?: string; puntos?: ClinicaListaResultado['puntos'] } | null
  if (d && d.ok === false) return { ok: false, error: d.error, puntos: [] }
  return { ok: true, puntos: d?.puntos || [] }
}

/* ============================================================
   AVISOS DE WHATSAPP — ver PLAN_WHATSAPP_META.md §8. No existe en el
   original (funcionalidad nueva).
   ============================================================ */
export async function cargarAvisosPendientes(): Promise<AvisoSaliente[]> {
  const { orgId } = useEstadoStaff()
  const { data, error } = await sb
    .from('notificaciones_salientes')
    .select('id,plantilla,variables,telefono_destino,destinatario_tipo,destinatario_id,estado,estado_entrega,error,intentos,created_at,enviado_at')
    .eq('organization_id', orgId.value || '')
    .eq('canal', 'whatsapp')
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) return []
  const avisos = (data as unknown as AvisoSaliente[]) || []
  // El teléfono de hoy de cada paciente: el de la fila es el que tenía al encolarse.
  const ids = [...new Set(avisos.filter((a) => a.destinatario_tipo === 'patient' && a.destinatario_id).map((a) => a.destinatario_id as string))]
  if (ids.length) {
    const { data: pacs } = await sb.from('patients').select('id,phone').in('id', ids)
    const tel = new Map(((pacs as Array<{ id: string; phone: string | null }> | null) || []).map((p) => [p.id, p.phone]))
    for (const a of avisos) if (a.destinatario_id && tel.has(a.destinatario_id)) a.telefono_actual = tel.get(a.destinatario_id) ?? null
  }
  return avisos
}

/** Vuelve a poner la fila en `pendiente` para que el dispatcher la recoja en el próximo ciclo. */
/** Vuelve a la cola. Si se pasa el teléfono actual del paciente, reemplaza al que quedó guardado al encolar (pudo haber cambiado, p. ej. el indicativo). */
export async function reintentarAviso(id: string, telefono?: string | null): Promise<void> {
  const { error } = await sb
    .from('notificaciones_salientes')
    .update({ estado: 'pendiente', proximo_intento_at: null, error: null, ...(telefono ? { telefono_destino: telefono } : {}) })
    .eq('id', id)
  if (error) throw new Error(error.message)
}

/** Fallback manual (PLAN_WHATSAPP_META.md §7): marca la fila como resuelta a mano, sin esperar al dispatcher. */
export async function marcarAvisoManual(id: string): Promise<void> {
  const { error } = await sb.from('notificaciones_salientes').update({ estado: 'manual' }).eq('id', id)
  if (error) throw new Error(error.message)
}

/**
 * Respuestas del paciente por WhatsApp — incluye los botones de respuesta
 * rápida de las plantillas (ej. "Confirmo asistencia"/"Necesito cancelar").
 * Solo lectura para que el staff decida qué hacer; no cancela ni confirma
 * nada solo (PLAN_WHATSAPP_META.md §2.4, decisión explícita).
 */
export async function cargarMensajesEntrantes(): Promise<MensajeEntranteWhatsapp[]> {
  const { orgId } = useEstadoStaff()
  const { data, error } = await sb
    .from('whatsapp_mensajes_entrantes')
    .select('id,telefono_origen,texto,patient_id,leido,created_at')
    .eq('organization_id', orgId.value || '')
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) return []
  return (data as unknown as MensajeEntranteWhatsapp[]) || []
}

export async function marcarMensajeEntranteLeido(id: string): Promise<void> {
  const { error } = await sb.from('whatsapp_mensajes_entrantes').update({ leido: true }).eq('id', id)
  if (error) throw new Error(error.message)
}

export interface FilaAuditoria {
  id: string
  created_at: string
  user_name: string | null
  user_role: string | null
  action: string | null
  detail: string | null
  patients: { name: string } | null
}

/** Igual a `loadAudit()` de index.html:10539-10542: las últimas 300 filas de `audit_log` (solo dirección puede leerla, `audit_select`). */
export async function cargarAuditoria(): Promise<FilaAuditoria[]> {
  const { data, error } = await sb.from('audit_log').select('id,created_at,user_name,user_role,action,detail,patients(name)').order('created_at', { ascending: false }).limit(300)
  if (error) throw new Error(error.message)
  return (data as unknown as FilaAuditoria[]) || []
}

/** Datos de "Suspensiones"/"Pacientes"/"Crecimiento" — mismas consultas que `loadAdmin()` (index.html:9111-9147) para esas pestañas. */
export async function cargarDatosAnalitica(rango: RangoFechas): Promise<DatosAnalitica> {
  const fromISO = new Date(rango.desde + 'T00:00:00').toISOString()
  const toISO = new Date(rango.hasta + 'T23:59:59.999').toISOString()
  const [periodo, todas, pacs, conteo] = await Promise.all([
    sb.from('appointments').select('starts_at,status,patient_id,professional_id,professionals(name)').gte('starts_at', fromISO).lte('starts_at', toISO),
    sb.from('appointments').select('patient_id,starts_at'),
    sb.from('patients').select('id,sex,birthdate,name'),
    sb.from('patients').select('*', { count: 'exact', head: true }),
  ])
  const err = periodo.error || todas.error || pacs.error
  if (err) throw new Error(err.message)
  return calcularAnalitica(
    (periodo.data as unknown as CitaAnalitica[]) || [],
    (todas.data as unknown as Array<{ patient_id: string | null; starts_at: string }>) || [],
    (pacs.data as unknown as PacienteAnalitica[]) || [],
    rango,
    conteo.count || 0
  )
}

function rangoISO(r: RangoFechas): { fromISO: string; toISO: string } {
  return { fromISO: new Date(r.desde + 'T00:00:00').toISOString(), toISO: new Date(r.hasta + 'T23:59:59.999').toISOString() }
}

/** Citas del periodo con estado y paciente — base de "KPIs" (`loadKpis()`) y "Metas" (`loadMetas()`), index.html:10404-10450. */
export async function cargarEstadosCitas(r: RangoFechas): Promise<Array<{ status: string; patient_id: string | null }>> {
  const { fromISO, toISO } = rangoISO(r)
  const { data, error } = await sb.from('appointments').select('status,patient_id').gte('starts_at', fromISO).lte('starts_at', toISO)
  if (error) throw new Error(error.message)
  return (data as Array<{ status: string; patient_id: string | null }>) || []
}

export interface CitaSinConfirmar {
  id: string
  starts_at: string
  patients: { name: string; phone: string | null; document: string | null } | null
  professionals: { name: string } | null
}

/** Igual a `loadConfirmar()` de index.html:10458-10466: citas `agendada` (sin confirmar) del periodo. */
export async function cargarCitasSinConfirmar(r: RangoFechas): Promise<CitaSinConfirmar[]> {
  const { fromISO, toISO } = rangoISO(r)
  const { data, error } = await sb.from('appointments').select('id,starts_at,patients(name,phone,document),professionals(name)').eq('status', 'agendada').gte('starts_at', fromISO).lte('starts_at', toISO).order('starts_at')
  if (error) throw new Error(error.message)
  return (data as unknown as CitaSinConfirmar[]) || []
}

export interface IndicadoresAgenda {
  totales: { total?: number; atendidas?: number; no_vinieron?: number; anuladas?: number; sobrecupos?: number; espera_prom?: number | null }
  profesionales: Array<{ nombre: string; horas_disponibles: number; horas_agendadas: number; ocupacion: number | null; total: number; atendidas: number; inasistencia: number; anuladas: number; sobrecupos: number; espera_prom: number | null; espera_max: number | null }>
  motivos_anulacion: Array<{ motivo: string; veces: number }>
}

/** Igual a `loadRendimiento()` de index.html:9589-9625: todo lo calcula la base (`agenda_indicadores`). */
export async function cargarIndicadoresAgenda(desde: string, hasta: string): Promise<IndicadoresAgenda> {
  const { data, error } = await sb.rpc('agenda_indicadores', { p_desde: desde, p_hasta: hasta })
  if (error) throw new Error('No se pudo calcular. ' + error.message)
  const d = data as unknown as (IndicadoresAgenda & { ok?: boolean; error?: string }) | null
  if (d && d.ok === false) throw new Error(d.error || 'No se pudo calcular.')
  return { totales: d?.totales || {}, profesionales: d?.profesionales || [], motivos_anulacion: d?.motivos_anulacion || [] }
}

/** Estadístico mensual (atenciones por CIE-10, sexo, edad, previsión y profesional). Lo calcula la base: `reporte_estadistico`. */
export async function cargarReporteEstadistico(desde: string, hasta: string): Promise<ReporteEstadistico> {
  const { data, error } = await sb.rpc('reporte_estadistico', { p_desde: desde, p_hasta: hasta })
  if (error) throw new Error(error.message)
  return data as unknown as ReporteEstadistico
}

/** Rangos de referencia visibles para la clínica: los globales y los propios (`rangos_referencia`, RLS). */
export async function cargarRangos(): Promise<RangoReferencia[]> {
  const { data, error } = await sb.from('rangos_referencia').select('id,organization_id,analito,unidad,sexo,edad_min,edad_max,ref_min,ref_max,nota').order('analito').order('sexo').order('edad_min')
  if (error) throw new Error(error.message)
  return (data || []) as RangoReferencia[]
}

/** Crea o edita un rango propio de la clínica (`rango_guardar`, exige `clinica_configurar`). */
export async function guardarRango(r: Partial<RangoReferencia>): Promise<void> {
  const { error } = await sb.rpc('rango_guardar', { p: r as never })
  if (error) throw new Error(error.message)
}

export async function eliminarRango(id: string): Promise<void> {
  const { error } = await sb.rpc('rango_eliminar', { p_id: id })
  if (error) throw new Error(error.message)
}
