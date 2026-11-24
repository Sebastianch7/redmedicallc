import { ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from './supabase'

export interface CuentaCobro {
  id: string
  metodo: 'zelle' | 'binance' | 'pago_movil' | string
  moneda: string
  datos?: Record<string, string | undefined>
  instrucciones?: string
}

interface CuentasResponse {
  cuentas?: CuentaCobro[]
}

interface DeclararResponse {
  ok?: boolean
  error?: string
  nota?: string
  diferencia?: boolean
  monto?: number
  moneda?: string
}

/** Lo que se debe, calculado por el servidor (`pago_cotizar`) en la moneda de la cuenta elegida. */
export interface Cotizacion {
  monto: number
  moneda: string
  monto_base: number
  moneda_base: string
  tasa: number | null
  tasa_fecha: string | null
}

/** Igual a `PAGO_NOMBRE`/`datosDeCuenta()` de portal.html:2800-2807, más la transferencia bancaria. */
export const PAGO_NOMBRE: Record<string, string> = { zelle: 'Zelle', binance: 'Binance', pago_movil: 'Pago Móvil', transferencia: 'Transferencia' }

/**
 * El monto SIEMPRE lo calcula el servidor: precio base (USD) → moneda de la cuenta, con la tasa BCV vigente.
 * La app solo lo muestra; lo que el paciente escribe queda como "monto declarado" para la verificación.
 */
export async function cotizar(
  concepto: 'teleconsulta' | 'plan_paciente',
  moneda: string,
  opciones: { cita?: string | null; plan?: string | null } = {}
): Promise<{ ok: true; cotizacion: Cotizacion } | { ok: false; error: string }> {
  const r = await resolve<{ ok?: boolean; error?: string } & Partial<Cotizacion>>(
    sb.rpc('pago_cotizar', { p_concepto: concepto, p_moneda: moneda, p_appointment: opciones.cita || undefined, p_plan: opciones.plan || undefined })
  )
  if (!r.ok) return { ok: false, error: r.error.message }
  if (!r.data.ok) return { ok: false, error: r.data.error || 'No pudimos calcular el monto.' }
  const d = r.data
  return {
    ok: true,
    cotizacion: {
      monto: Number(d.monto),
      moneda: String(d.moneda),
      monto_base: Number(d.monto_base),
      moneda_base: String(d.moneda_base),
      tasa: d.tasa == null ? null : Number(d.tasa),
      tasa_fecha: d.tasa_fecha ?? null,
    },
  }
}

/** "USD 10 × 886,2271 (tasa BCV del 23/10/2026)": de dónde sale el monto en bolívares. Puro. */
export function detalleTasa(c: Cotizacion | null): string | null {
  if (!c || c.tasa == null || !c.tasa_fecha) return null
  const [a, m, d] = c.tasa_fecha.split('-')
  const tasa = c.tasa.toLocaleString('es-CL', { maximumFractionDigits: 4 })
  return `${c.moneda_base} ${c.monto_base.toLocaleString('es-CL')} × ${tasa} (tasa BCV del ${d}/${m}/${a})`
}

const COMPROBANTE_TIPOS = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
const COMPROBANTE_MAX = 5 * 1024 * 1024

/** Sube el comprobante a la carpeta del usuario (bucket privado `comprobantes`) y devuelve la ruta para el pago. */
export async function subirComprobante(archivo: File): Promise<{ ok: true; ruta: string } | { ok: false; error: string }> {
  if (!COMPROBANTE_TIPOS.includes(archivo.type)) return { ok: false, error: 'El comprobante tiene que ser una foto (JPG, PNG) o un PDF.' }
  if (archivo.size > COMPROBANTE_MAX) return { ok: false, error: 'El comprobante pesa más de 5 MB. Probá con una captura de pantalla.' }
  const { data: s } = await sb.auth.getSession()
  const uid = s.session?.user.id
  if (!uid) return { ok: false, error: 'Se venció tu sesión. Entrá de nuevo.' }
  const ext = archivo.type === 'application/pdf' ? 'pdf' : archivo.type.split('/')[1].replace('jpeg', 'jpg')
  const ruta = `${uid}/${crypto.randomUUID()}.${ext}`
  const { error } = await sb.storage.from('comprobantes').upload(ruta, archivo, { contentType: archivo.type, upsert: false })
  if (error) return { ok: false, error: 'No pudimos subir el comprobante. Probá de nuevo.' }
  return { ok: true, ruta }
}

export function datosDeCuenta(c: CuentaCobro): Array<[string, string | undefined]> {
  const d = c.datos || {}
  if (c.metodo === 'zelle') return [['Correo', d.correo], ['A nombre de', d.titular]]
  if (c.metodo === 'binance') return [['ID de Binance', d.id_binance], ['Alias', d.alias]]
  if (c.metodo === 'pago_movil')
    return [
      ['Banco', d.banco],
      ['Teléfono', d.telefono],
      ['Cédula / RIF', d.cedula_rif],
    ]
  if (c.metodo === 'transferencia')
    return [
      ['Banco', d.banco],
      ['Cuenta', d.cuenta],
      ['A nombre de', d.titular],
      ['Cédula / RIF', d.cedula_rif],
    ]
  return Object.entries(d)
}

const abierta = ref(false)
const citaId = ref<string | null>(null)
const cargando = ref(false)
const cuentas = ref<CuentaCobro[]>([])
const cuentaElegida = ref('')
const monto = ref('')
const referencia = ref('')
const mensaje = ref<string | null>(null)
const enviando = ref(false)
const listo = ref<string | null>(null)
const cotizacion = ref<Cotizacion | null>(null)
const errorCotizacion = ref<string | null>(null)
const comprobante = ref<File | null>(null)
/** Una por apertura del modal: si el paciente toca "Registrar" dos veces (o se corta y reintenta), no se duplica. */
let clave = ''

/**
 * Pago manual de una teleconsulta — igual a `abrirPago()`/`pgEnviar.onclick`
 * de portal.html:2810-2892. Se abre desde `modules/teleconsultas` (lista) y
 * desde el hero de Inicio (T3.inicio.4) — por eso vive en `core/`, mismo
 * criterio que `core/perfilMedico.ts`/`core/useDescarga.ts`.
 */
export function usePagoTeleconsulta() {
  async function abrir(idCita: string, orgId: string, montoSugerido?: string | number): Promise<void> {
    citaId.value = idCita
    abierta.value = true
    cargando.value = true
    cuentas.value = []
    cuentaElegida.value = ''
    monto.value = montoSugerido != null ? String(montoSugerido) : ''
    referencia.value = ''
    mensaje.value = null
    listo.value = null
    cotizacion.value = null
    errorCotizacion.value = null
    comprobante.value = null
    clave = crypto.randomUUID()

    try {
      const { data, error } = await sb.rpc('cobro_donde_pagar', { p_concepto: 'teleconsulta', p_org: orgId || undefined })
      cuentas.value = error ? [] : ((data as CuentasResponse)?.cuentas ?? [])
    } catch {
      cuentas.value = []
    }
    cargando.value = false
    if (cuentas.value.length) await elegirCuenta(cuentas.value[0].id)
  }

  /** Al elegir la cuenta se recalcula lo que se debe en su moneda (USD, o Bs a la tasa BCV) y se propone ese monto. */
  async function elegirCuenta(id: string): Promise<void> {
    cuentaElegida.value = id
    const c = cuentas.value.find((x) => x.id === id)
    if (!c || !citaId.value) return
    const r = await cotizar('teleconsulta', c.moneda, { cita: citaId.value })
    if (cuentaElegida.value !== id) return // cambió de cuenta mientras se calculaba
    cotizacion.value = r.ok ? r.cotizacion : null
    errorCotizacion.value = r.ok ? null : r.error
    if (r.ok) monto.value = String(r.cotizacion.monto)
  }

  function cerrar(): void {
    abierta.value = false
  }

  async function enviar(): Promise<void> {
    const mto = parseFloat(monto.value)
    const ref = referencia.value.trim()
    if (!cuentaElegida.value) {
      mensaje.value = 'Elegí una forma de pago.'
      return
    }
    if (!ref) {
      mensaje.value = 'Falta el número de operación o la referencia.'
      return
    }
    if (!(mto > 0)) {
      mensaje.value = 'Poné el monto que pagaste.'
      return
    }
    if (errorCotizacion.value) {
      mensaje.value = errorCotizacion.value
      return
    }
    mensaje.value = null
    enviando.value = true
    let ruta: string | undefined
    if (comprobante.value) {
      const s = await subirComprobante(comprobante.value)
      if (!s.ok) {
        enviando.value = false
        mensaje.value = s.error
        return
      }
      ruta = s.ruta
    }
    const r = await resolve<DeclararResponse>(
      sb.rpc('pago_declarar', {
        p_concepto: 'teleconsulta',
        p_cuenta_cobro: cuentaElegida.value,
        p_monto: mto,
        p_referencia: ref,
        p_appointment: citaId.value || undefined,
        p_comprobante: ruta,
        p_clave: clave,
      })
    )
    enviando.value = false
    if (!r.ok || !r.data.ok) {
      mensaje.value = !r.ok ? r.error.message : r.data.error || 'No se pudo registrar el pago.'
      return
    }
    listo.value = r.data.nota || 'Pago registrado.'
  }

  return {
    abierta, citaId, cargando, cuentas, cuentaElegida, monto, referencia, mensaje, enviando, listo,
    cotizacion, errorCotizacion, comprobante, abrir, cerrar, enviar, elegirCuenta,
  }
}
