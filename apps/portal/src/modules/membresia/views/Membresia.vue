<script setup lang="ts">
/**
 * Membresía: qué incluye, cuánto cuesta, si está vigente, y contratarla o renovarla — por pago móvil, transferencia,
 * Zelle o Binance a RedMédica (la verifica la plataforma), con el monto calculado por el servidor en la moneda de la
 * cuenta (Bs a la tasa BCV). La tarjeta (Flow) aparece solo si la pasarela vuelve a habilitarse. Al vencer se pierden
 * los beneficios, nunca el acceso a lo clínico. El precio es de ejemplo hasta que se definan las cifras.
 */
import { computed, onMounted, ref } from 'vue'
import { fecha } from '@redmedica/date-utils'
import Icon from '../../../core/Icon.vue'
import { ir } from '../../../core/estado'
import { montoTarifa } from '../../../core/tarifa'
import { usePagoOnline } from '../../../core/pagoOnline'
import { PAGO_NOMBRE, datosDeCuenta, detalleTasa } from '../../../core/pagoTeleconsulta'
import { useMembresia } from '../composables/useMembresia'

const {
  cargando, error, plan, estado, ultimoPago, esperando, cuentas, cotizacion, errorCotizacion,
  cargar, cargarCuentas, cotizarCuenta, declarar,
} = useMembresia()
const { configurada, yendo, revisar, pagar } = usePagoOnline()

const precio = computed(() => (plan.value ? montoTarifa({ precio: plan.value.precio, moneda: plan.value.moneda }) : null))
const errorOnline = ref<string | null>(null)

const transferencia = ref(false)
const cuenta = ref('')
const monto = ref('')
const referencia = ref('')
const comprobante = ref<File | null>(null)
const enviando = ref(false)
const mensaje = ref<{ ok: boolean; texto: string } | null>(null)

async function onTarjeta(): Promise<void> {
  errorOnline.value = null
  const r = await pagar({ concepto: 'plan_paciente', plan: plan.value?.codigo || 'plus' })
  if (r) errorOnline.value = r.error
}

async function onTransferencia(): Promise<void> {
  transferencia.value = true
  mensaje.value = null
  await cargarCuentas()
  if (cuentas.value.length && !cuenta.value) await onCuenta(cuentas.value[0].id)
}

async function onCuenta(id: string): Promise<void> {
  cuenta.value = id
  const m = await cotizarCuenta(id)
  if (m != null && cuenta.value === id) monto.value = String(m)
}

function onComprobante(e: Event): void {
  comprobante.value = (e.target as HTMLInputElement).files?.[0] || null
}

async function onDeclarar(): Promise<void> {
  const m = parseFloat(monto.value.replace(',', '.'))
  if (!cuenta.value) return void (mensaje.value = { ok: false, texto: 'Elegí a qué cuenta transferiste.' })
  if (!(m > 0)) return void (mensaje.value = { ok: false, texto: 'Poné el monto que transferiste.' })
  if (!referencia.value.trim()) return void (mensaje.value = { ok: false, texto: 'Falta el número de operación.' })
  if (errorCotizacion.value) return void (mensaje.value = { ok: false, texto: errorCotizacion.value })
  enviando.value = true
  const r = await declarar(cuenta.value, m, referencia.value.trim(), comprobante.value)
  enviando.value = false
  mensaje.value = { ok: r.ok, texto: r.mensaje }
  if (r.ok) transferencia.value = false
}

onMounted(() => {
  void cargar()
  void revisar()
})
</script>

<template>
  <button class="btn btn-fant btn-sm mb-85" @click="ir('inicio')">‹ Volver</button>

  <div v-if="cargando" class="cargando">Cargando…</div>
  <div v-else-if="error" class="aviso err">{{ error }}</div>
  <div v-else-if="!plan" class="vacio"><span class="ic"><Icon name="verificado" :size="30" /></span>La membresía todavía no está disponible.</div>
  <template v-else>
    <div class="card memb-hero" :class="{ activa: estado.activa }">
      <div class="memb-cab">
        <div>
          <div class="memb-nombre"><Icon name="verificado" :size="18" /> {{ plan.nombre }}</div>
          <div class="memb-precio">{{ precio }} <span>/ {{ plan.dias }} días</span></div>
        </div>
        <span v-if="estado.activa" class="et2 ok">Activa</span>
      </div>
      <p class="memb-desc">{{ plan.descripcion }}</p>
      <ul class="memb-lista">
        <li><Icon name="chat" :size="16" /> Consultas por chat con los médicos adheridos al plan.</li>
        <li><Icon name="red" :size="16" /> Médicos de otras clínicas de la red, no solo de la tuya.</li>
        <li><Icon name="escudo" :size="16" /> Sin pagar cada consulta mientras el plan esté vigente.</li>
      </ul>
      <div v-if="estado.activa" class="aviso memb-aviso" :class="estado.renovar ? 'warn' : 'ok'">
        <template v-if="estado.hasta">
          {{ estado.renovar ? 'Vence' : 'Vigente hasta' }} el <b>{{ fecha(estado.hasta + 'T12:00:00') }}</b>
          ({{ estado.quedan === 0 ? 'hoy' : `${estado.quedan} ${estado.quedan === 1 ? 'día' : 'días'}` }}).
          <template v-if="estado.renovar"> Renová para no perder los beneficios.</template>
        </template>
        <template v-else>Vigente.</template>
      </div>
      <div v-else-if="estado.vencio" class="aviso warn memb-aviso">
        Tu membresía venció el <b>{{ fecha(estado.vencio + 'T12:00:00') }}</b>: ya no tenés el chat con los médicos de la red.
        Tu historia, tus recetas y tus exámenes siguen disponibles como siempre.
      </div>
      <button class="btn btn-sec btn-full btn-sm mt-70" @click="ir('red')">Ver médicos que aceptan el plan</button>
    </div>

    <div v-if="esperando" class="aviso info">
      Registramos tu pago de <b>{{ montoTarifa({ precio: ultimoPago!.monto, moneda: ultimoPago!.moneda }) }}</b> del {{ fecha(ultimoPago!.created_at) }}.
      {{ ultimoPago!.estado === 'en_revision' ? 'RedMédica lo está revisando ahora' : 'RedMédica lo va a verificar' }}; te avisamos cuando se active.
    </div>
    <div v-else-if="ultimoPago?.estado === 'rechazado' && ultimoPago.motivo_rechazo" class="aviso err">
      Tu último pago no se pudo confirmar: {{ ultimoPago.motivo_rechazo }}
    </div>
    <div v-if="mensaje" class="aviso" :class="mensaje.ok ? 'ok' : 'err'">{{ mensaje.texto }}</div>

    <template v-if="!esperando && (!estado.activa || estado.renovar)">
      <div class="sec-tit">{{ estado.activa ? 'Renovar' : 'Contratar' }}</div>
      <div v-if="configurada" class="card pago-online">
        <div class="fw7">Pagá con tarjeta</div>
        <p class="memb-pago-desc">Crédito, débito o MACH, en la página segura de Flow. Se activa apenas se confirma.</p>
        <button class="btn btn-full" :disabled="yendo" @click="onTarjeta">{{ yendo ? 'Abriendo el pago…' : `Pagar ${precio}` }}</button>
        <div v-if="errorOnline" class="aviso err memb-err-online">{{ errorOnline }}</div>
      </div>

      <button v-if="!transferencia" class="btn btn-fant btn-full mt-50" @click="onTransferencia">
        {{ configurada ? 'Prefiero pagar por transferencia o pago móvil' : 'Pagar por pago móvil, transferencia, Zelle o Binance' }}
      </button>
      <div v-else class="card mt-50">
        <h3>Pago a RedMédica</h3>
        <div v-if="!cuentas.length" class="aviso warn m-0">RedMédica todavía no cargó sus cuentas de cobro. Escribinos y te ayudamos.</div>
        <template v-else>
          <label v-for="c in cuentas" :key="c.id" class="item bloque mano">
            <div class="cab">
              <input :checked="cuenta === c.id" type="radio" name="cuenta-plan" :value="c.id" @change="onCuenta(c.id)" />
              <strong>{{ PAGO_NOMBRE[c.metodo] || c.metodo }}</strong>
              <span class="et2">{{ c.moneda }}</span>
            </div>
            <div class="dato-grid mt-50">
              <div v-for="[k, v] in datosDeCuenta(c).filter(([, v]) => v)" :key="k" class="dato"><dt>{{ k }}</dt><dd>{{ v }}</dd></div>
            </div>
          </label>
          <div v-if="cotizacion" class="aviso info memb-cotiz">
            A pagar: <b>{{ montoTarifa({ precio: cotizacion.monto, moneda: cotizacion.moneda }) }}</b>
            <div v-if="detalleTasa(cotizacion)" class="fs-78 mt-15">{{ detalleTasa(cotizacion) }}</div>
          </div>
          <div v-else-if="errorCotizacion" class="aviso warn memb-cotiz">{{ errorCotizacion }}</div>
          <div class="campo mt-70"><label>Monto que pagaste</label><input v-model="monto" inputmode="decimal" /></div>
          <div class="campo"><label>Número de operación o referencia</label><input v-model="referencia" maxlength="80" /></div>
          <div class="campo">
            <label>Comprobante (foto o PDF, opcional pero acelera la verificación)</label>
            <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" @change="onComprobante" />
          </div>
          <button class="btn btn-full" :disabled="enviando" @click="onDeclarar">{{ enviando ? 'Enviando…' : 'Ya pagué' }}</button>
        </template>
      </div>
    </template>
  </template>
</template>

<style scoped>
.memb-hero.activa {
  border-color: var(--verde);
}
.memb-cab {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.6rem;
}
.memb-nombre {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-weight: 700;
  color: var(--verde-osc);
}
.memb-precio {
  font-family: var(--display);
  font-size: 1.6rem;
  font-weight: 700;
  margin-top: 0.15rem;
}
.memb-precio span {
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--gris-2);
}
.memb-desc {
  font-size: 0.88rem;
  color: var(--gris);
  margin: 0.4rem 0 0.6rem;
}
.memb-lista {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 0.4rem;
  font-size: 0.85rem;
}
.memb-lista li {
  display: flex;
  gap: 0.45rem;
  align-items: flex-start;
}
</style>

<style scoped>
.memb-aviso{margin:.7rem 0 0}
.memb-pago-desc{font-size:.82rem;color:var(--gris);margin:.2rem 0 .6rem}
.memb-err-online{margin:.6rem 0 0;font-size:.82rem}
.memb-cotiz{margin:.7rem 0 0;font-size:.86rem}
</style>
