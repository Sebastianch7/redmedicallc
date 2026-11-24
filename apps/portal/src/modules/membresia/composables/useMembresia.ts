import { computed, ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from '../../../core/supabase'
import { cotizar, subirComprobante, type Cotizacion, type CuentaCobro } from '../../../core/pagoTeleconsulta'
import { vigencia, type PeriodoPlan, type PlanPaciente } from '../membresia'

interface PagoPlan {
  id: string
  estado: string
  monto: number
  moneda: string
  created_at: string
  motivo_rechazo: string | null
  proveedor: string
}

/**
 * La membresía del paciente: el plan que ofrece RedMédica, si lo tiene vigente y cómo pagarlo. El pago del plan se le
 * hace a RedMédica (no a la clínica): por pago móvil, transferencia, Zelle o Binance, y la plataforma lo verifica (la
 * pasarela con tarjeta está congelada desde 2026-10-21). El monto lo calcula el servidor en la moneda de la cuenta.
 */
export function useMembresia() {
  const cargando = ref(true)
  const error = ref<string | null>(null)
  const plan = ref<PlanPaciente | null>(null)
  const periodos = ref<PeriodoPlan[]>([])
  const ultimoPago = ref<PagoPlan | null>(null)
  const cuentas = ref<CuentaCobro[]>([])
  const cotizacion = ref<Cotizacion | null>(null)
  const errorCotizacion = ref<string | null>(null)
  /** Una por formulario abierto: reenviar (doble toque, corte de red) no duplica el pago. */
  let clave = crypto.randomUUID()

  const estado = computed(() => vigencia(periodos.value))
  const esperando = computed(() => ultimoPago.value?.estado === 'esperando' || ultimoPago.value?.estado === 'en_revision')

  async function cargar(): Promise<void> {
    cargando.value = !plan.value
    error.value = null
    const { data: s } = await sb.auth.getSession()
    const uid = s.session?.user.id
    const [p, per, pg] = await Promise.all([
      sb.from('planes_paciente').select('codigo,nombre,descripcion,precio,moneda,dias').eq('codigo', 'plus').maybeSingle(),
      sb.from('patient_plans').select('plan,desde,hasta').eq('activo', true).order('desde'),
      sb.from('pagos').select('id,estado,monto,moneda,created_at,motivo_rechazo,proveedor')
        .eq('account_id', uid || '').eq('concepto', 'plan_paciente').neq('estado', 'iniciado').order('created_at', { ascending: false }).limit(1),
    ])
    cargando.value = false
    if (p.error) {
      error.value = p.error.message
      return
    }
    plan.value = p.data ? { ...(p.data as PlanPaciente), precio: Number((p.data as PlanPaciente).precio) } : null
    periodos.value = (per.data as PeriodoPlan[]) || []
    ultimoPago.value = ((pg.data as PagoPlan[]) || [])[0] || null
  }

  async function cargarCuentas(): Promise<void> {
    const r = await resolve<{ cuentas?: CuentaCobro[] }>(sb.rpc('cobro_donde_pagar', { p_concepto: 'plan_paciente' }))
    cuentas.value = r.ok ? r.data.cuentas || [] : []
    clave = crypto.randomUUID()
  }

  /** Lo que se debe en la moneda de esa cuenta (USD, o Bs a la tasa BCV vigente). */
  async function cotizarCuenta(cuenta: string): Promise<number | null> {
    const c = cuentas.value.find((x) => x.id === cuenta)
    cotizacion.value = null
    errorCotizacion.value = null
    if (!c) return null
    const r = await cotizar('plan_paciente', c.moneda, { plan: plan.value?.codigo || 'plus' })
    if (!r.ok) {
      errorCotizacion.value = r.error
      return null
    }
    cotizacion.value = r.cotizacion
    return r.cotizacion.monto
  }

  async function declarar(cuenta: string, monto: number, referencia: string, comprobante: File | null): Promise<{ ok: boolean; mensaje: string }> {
    let ruta: string | undefined
    if (comprobante) {
      const s = await subirComprobante(comprobante)
      if (!s.ok) return { ok: false, mensaje: s.error }
      ruta = s.ruta
    }
    const r = await resolve<{ ok?: boolean; error?: string; nota?: string }>(
      sb.rpc('pago_declarar', {
        p_concepto: 'plan_paciente',
        p_cuenta_cobro: cuenta,
        p_monto: monto,
        p_referencia: referencia,
        p_plan: plan.value?.codigo || 'plus',
        p_comprobante: ruta,
        p_clave: clave,
      })
    )
    if (!r.ok || !r.data.ok) return { ok: false, mensaje: !r.ok ? r.error.message : r.data.error || 'No se pudo registrar el pago.' }
    await cargar()
    return { ok: true, mensaje: r.data.nota || 'Registramos tu pago.' }
  }

  return {
    cargando, error, plan, estado, ultimoPago, esperando, cuentas, cotizacion, errorCotizacion,
    cargar, cargarCuentas, cotizarCuenta, declarar,
  }
}
