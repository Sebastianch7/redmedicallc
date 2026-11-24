<script setup lang="ts">
/**
 * Membresía del médico con RedMédica: estado (vigente, por vencer, vencida), y pagarla o renovarla por pago móvil,
 * transferencia, Zelle o Binance. La paga el propio médico o la dirección de su clínica; la verifica RedMédica y, al
 * confirmarla, se extiende desde el vencimiento (no se pierden días). Al vencer se pierden la plataforma y los
 * beneficios (directorio, destacado); la información clínica queda en solo lectura, nunca se pierde.
 * El monto lo calcula el servidor en la moneda de la cuenta elegida (Bs a la tasa BCV).
 */
import { computed, onMounted, ref } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { sb } from '../../../core/supabase'
import { PAGO_METODO } from '../../administracion/constants'

const props = defineProps<{ profId: string }>()
const { toast } = useNotify()

interface Estado {
  ok: boolean
  error?: string
  estado: 'sin_membresia' | 'vigente' | 'por_vencer' | 'vencida'
  plan: string | null
  fin: string | null
  dias_restantes: number | null
  pago_en_verificacion: boolean
}
interface Plan {
  codigo: string
  nombre: string
  descripcion: string
  precio: number
  moneda: string
  dias: number
}
interface Cuenta {
  id: string
  metodo: string
  moneda: string
  datos: Record<string, string>
  instrucciones: string | null
}

const estado = ref<Estado | null>(null)
const planes = ref<Plan[]>([])
const pagando = ref(false)
const cuentas = ref<Cuenta[]>([])
const plan = ref('destacado')
const cuenta = ref('')
const cotizacion = ref<{ monto: number; moneda: string; tasa: number | null; tasa_fecha: string | null } | null>(null)
const errorCotizacion = ref<string | null>(null)
const monto = ref('')
const referencia = ref('')
const comprobante = ref<File | null>(null)
const enviando = ref(false)
let clave = ''

const n = (v: number) => Number(v).toLocaleString('es-CL', { maximumFractionDigits: 4 })
const fechaCorta = (iso: string | null) => (iso ? iso.split('-').reverse().join('/') : '')
const puedeRenovar = computed(() => estado.value && !estado.value.pago_en_verificacion && estado.value.estado !== 'vigente')

async function cargar(): Promise<void> {
  const [e, p] = await Promise.all([
    sb.rpc('membresia_estado', { p_tipo: 'profesional', p_titular: props.profId }),
    sb.from('planes_profesional').select('codigo,nombre,descripcion,precio,moneda,dias').order('precio'),
  ])
  estado.value = (e.data as Estado | null) || { ok: false, error: e.error?.message } as Estado
  planes.value = ((p.data as Plan[] | null) || []).map((x) => ({ ...x, precio: Number(x.precio) }))
}

async function abrirPago(): Promise<void> {
  pagando.value = true
  clave = crypto.randomUUID()
  referencia.value = ''
  comprobante.value = null
  const { data } = await sb.rpc('cobro_donde_pagar', { p_concepto: 'membresia_medico' })
  cuentas.value = ((data as { cuentas?: Cuenta[] } | null)?.cuentas) || []
  if (cuentas.value.length) await elegir(cuentas.value[0].id)
}

async function elegir(id: string): Promise<void> {
  cuenta.value = id
  const c = cuentas.value.find((x) => x.id === id)
  cotizacion.value = null
  errorCotizacion.value = null
  if (!c) return
  const { data, error } = await sb.rpc('pago_cotizar', { p_concepto: 'membresia_medico', p_moneda: c.moneda, p_plan: plan.value, p_professional: props.profId })
  if (cuenta.value !== id) return
  const r = data as { ok?: boolean; error?: string; monto?: number; moneda?: string; tasa?: number | null; tasa_fecha?: string | null } | null
  if (error || !r?.ok) {
    errorCotizacion.value = error?.message || r?.error || 'No se pudo calcular el monto'
    return
  }
  cotizacion.value = { monto: Number(r.monto), moneda: String(r.moneda), tasa: r.tasa ?? null, tasa_fecha: r.tasa_fecha ?? null }
  monto.value = String(r.monto)
}

function onComprobante(e: Event): void {
  comprobante.value = (e.target as HTMLInputElement).files?.[0] || null
}

async function declarar(): Promise<void> {
  const m = parseFloat(monto.value.replace(',', '.'))
  if (!cuenta.value) return void toast('Elegí a qué cuenta pagaste', 'err')
  if (!(m > 0)) return void toast('Poné el monto que pagaste', 'err')
  if (!referencia.value.trim()) return void toast('Falta el número de operación', 'err')
  if (errorCotizacion.value) return void toast(errorCotizacion.value, 'err')
  enviando.value = true
  let ruta: string | undefined
  if (comprobante.value) {
    const f = comprobante.value
    if (f.size > 5 * 1024 * 1024) {
      enviando.value = false
      return void toast('El comprobante pesa más de 5 MB', 'err')
    }
    const { data: s } = await sb.auth.getSession()
    const ext = f.type === 'application/pdf' ? 'pdf' : (f.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg')
    ruta = `${s.session?.user.id}/${crypto.randomUUID()}.${ext}`
    const { error } = await sb.storage.from('comprobantes').upload(ruta, f, { contentType: f.type })
    if (error) {
      enviando.value = false
      return void toast('No se pudo subir el comprobante (foto JPG/PNG o PDF)', 'err')
    }
  }
  const { data, error } = await sb.rpc('pago_declarar', {
    p_concepto: 'membresia_medico',
    p_cuenta_cobro: cuenta.value,
    p_monto: m,
    p_referencia: referencia.value.trim(),
    p_plan: plan.value,
    p_professional: props.profId,
    p_comprobante: ruta,
    p_clave: clave,
  })
  enviando.value = false
  const r = data as { ok?: boolean; error?: string; nota?: string } | null
  if (error || !r?.ok) return void toast(error?.message || r?.error || 'No se pudo registrar el pago', 'err')
  toast(r.nota || 'Pago registrado', 'ok')
  pagando.value = false
  await cargar()
}

onMounted(cargar)
</script>

<template>
  <div>
    <div v-if="!estado" class="u-fs-13 u-suave">Consultando…</div>
    <div v-else-if="!estado.ok" class="note note-info u-fs-125 u-m-0">{{ estado.error || 'No se pudo consultar la membresía.' }}</div>
    <template v-else>
      <div v-if="estado.estado === 'vigente'" class="note note-ok u-m-0">
        <b>Membresía al día</b><template v-if="estado.fin"> hasta el {{ fechaCorta(estado.fin) }}</template>.
      </div>
      <div v-else-if="estado.estado === 'por_vencer'" class="note note-warn u-m-0">
        <b>La membresía vence el {{ fechaCorta(estado.fin) }}</b>
        ({{ estado.dias_restantes === 0 ? 'hoy' : `en ${estado.dias_restantes} ${estado.dias_restantes === 1 ? 'día' : 'días'}` }}).
        Renovala para no perder el directorio ni la plataforma.
      </div>
      <div v-else-if="estado.estado === 'vencida'" class="note note-warn u-m-0">
        <b>La membresía venció<template v-if="estado.fin"> el {{ fechaCorta(estado.fin) }}</template>.</b>
        Sin membresía no aparece en el directorio y la plataforma queda en solo lectura: las historias clínicas se pueden ver y
        exportar, nunca se pierden.
      </div>
      <div v-else class="note note-info u-m-0 u-fs-125">Sin membresía de RedMédica.</div>

      <div v-if="estado.pago_en_verificacion" class="note note-info memb-verificando">
        Hay un pago de la membresía esperando que RedMédica lo verifique.
      </div>

      <button v-if="(puedeRenovar || estado.estado === 'vigente') && !pagando && !estado.pago_en_verificacion" class="btn u-mt-10" @click="abrirPago">
        {{ estado.estado === 'vigente' ? 'Pagar por adelantado' : estado.estado === 'sin_membresia' ? 'Contratar la membresía' : 'Renovar la membresía' }}
      </button>

      <div v-if="pagando" class="memb-pago">
        <div class="field">
          <label for="mm-plan">Plan</label>
          <select id="mm-plan" v-model="plan" @change="cuenta && elegir(cuenta)">
            <option v-for="p in planes" :key="p.codigo" :value="p.codigo">{{ p.nombre }} · {{ p.moneda }} {{ n(p.precio) }} / {{ p.dias }} días</option>
          </select>
        </div>
        <div v-if="!cuentas.length" class="note note-warn u-m-0">RedMédica todavía no cargó cuentas de cobro.</div>
        <template v-else>
          <label v-for="c in cuentas" :key="c.id" class="memb-cuenta">
            <input type="radio" name="mm-cuenta" :checked="cuenta === c.id" class="memb-radio" @change="elegir(c.id)" />
            <b>{{ PAGO_METODO[c.metodo] || c.metodo }}</b> · {{ c.moneda }}
            <span class="u-suave"> — {{ Object.values(c.datos || {}).filter(Boolean).join(' · ') }}</span>
          </label>
          <div v-if="cotizacion" class="note note-info memb-cotiz">
            A pagar: <b>{{ cotizacion.moneda }} {{ n(cotizacion.monto) }}</b>
            <span v-if="cotizacion.tasa" class="u-suave"> (tasa BCV {{ n(cotizacion.tasa) }} del {{ fechaCorta(cotizacion.tasa_fecha) }})</span>
          </div>
          <div v-else-if="errorCotizacion" class="note note-warn memb-cotiz-error">{{ errorCotizacion }}</div>
          <div class="memb-datos">
            <div class="field memb-col-monto"><label for="mm-monto">Monto que pagaste</label><input id="mm-monto" v-model="monto" inputmode="decimal" /></div>
            <div class="field memb-col-ref"><label for="mm-ref">Número de operación</label><input id="mm-ref" v-model="referencia" maxlength="80" /></div>
          </div>
          <div class="field">
            <label for="mm-comp">Comprobante (foto o PDF)</label>
            <input id="mm-comp" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" @change="onComprobante" />
          </div>
          <div class="u-flex u-gap-8">
            <button class="btn btn-primary" :disabled="enviando" @click="declarar">{{ enviando ? 'Enviando…' : 'Ya pagué' }}</button>
            <button class="btn btn-ghost" @click="pagando = false">Cancelar</button>
          </div>
        </template>
      </div>
    </template>
  </div>
</template>

<style scoped>
.memb-verificando{margin:8px 0 0;font-size:12.5px}
.memb-pago{border:1px solid var(--border);border-radius:var(--radius-sm);padding:13px;margin-top:10px}
.memb-cuenta{display:block;padding:7px 0;border-bottom:1px solid var(--border);cursor:pointer;font-size:13px}
.memb-radio{margin-right:6px}
.memb-cotiz{margin:10px 0 0;font-size:13px}
.memb-cotiz-error{margin:10px 0 0;font-size:12.5px}
.memb-datos{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px}
.memb-col-monto{flex:1 1 140px}
.memb-col-ref{flex:2 1 200px}
</style>
