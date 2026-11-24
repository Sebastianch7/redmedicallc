<script setup lang="ts">
/**
 * Pagar una teleconsulta — igual a `abrirPago()` de portal.html:2810-2892.
 * Ninguno de los tres métodos avisa solo: el paciente paga por fuera, deja
 * la referencia, y alguien la verifica del lado de la clínica. La sala se
 * abre recién cuando confirman el pago (no acá).
 */
import { usePagoTeleconsulta, PAGO_NOMBRE, datosDeCuenta, detalleTasa } from '../core/pagoTeleconsulta'
import { montoTarifa } from '../core/tarifa'
import { useFicha } from '../core/useFicha'
import { ref, watch } from 'vue'
import { usePagoOnline } from '../core/pagoOnline'

const {
  abierta, citaId, cargando, cuentas, cuentaElegida, monto, referencia, mensaje, enviando, listo,
  cotizacion, errorCotizacion, comprobante, cerrar, enviar, elegirCuenta,
} = usePagoTeleconsulta()

function onComprobante(e: Event): void {
  comprobante.value = (e.target as HTMLInputElement).files?.[0] || null
}

/** Pago con tarjeta por Flow, si la pasarela está habilitada. Si la clínica no cobra en pesos, queda la transferencia. */
const { configurada, yendo, revisar, pagar } = usePagoOnline()
const errorOnline = ref<string | null>(null)
const sinOnline = ref(false)
watch(abierta, (v) => {
  if (!v) return
  errorOnline.value = null
  sinOnline.value = false
  void revisar()
})
async function onPagarConTarjeta(): Promise<void> {
  if (!citaId.value) return
  errorOnline.value = null
  const r = await pagar({ concepto: 'teleconsulta', cita_id: citaId.value })
  if (r) {
    errorOnline.value = r.error
    sinOnline.value = Boolean(r.manual)
  }
}
const { cargar: recargarFicha } = useFicha()

function onEntendido(): void {
  cerrar()
  recargarFicha()
}
</script>

<template>
  <div v-if="abierta" class="ov-fondo" @click.self="cerrar">
    <div class="ov-caja">
      <div v-if="listo">
        <div class="aviso ok m-0"><b>Listo.</b> {{ listo }}</div>
        <button class="btn btn-full mt-80" @click="onEntendido">Entendido</button>
      </div>

      <div v-else-if="cargando">
        <h3 class="pago-tit">Pagar la consulta</h3>
        <p class="fs-86 t-gris">Cargando formas de pago…</p>
      </div>

      <div v-else-if="!cuentas.length">
        <h3 class="pago-tit pago-tit-sep">Pagar la consulta</h3>
        <div class="aviso warn pago-aviso-sep">Esta clínica todavía no cargó sus formas de pago. Escribile para coordinar cómo abonar.</div>
        <button class="btn btn-fant btn-full" @click="cerrar">Cerrar</button>
      </div>

      <template v-else>
        <div v-if="configurada && !sinOnline" class="card pago-online">
          <div class="fw7">Pagá con tarjeta</div>
          <p class="pago-online-txt">Crédito, débito o MACH, en la página segura de Flow. La sala se habilita apenas se confirma.</p>
          <button class="btn btn-full" :disabled="yendo" @click="onPagarConTarjeta">{{ yendo ? 'Abriendo el pago…' : 'Pagar con tarjeta' }}</button>
          <div v-if="errorOnline" class="aviso err pago-online-err">{{ errorOnline }}</div>
        </div>
        <div v-else-if="errorOnline" class="aviso info fs-82">{{ errorOnline }}</div>

        <h3 class="pago-tit pago-tit-sep2">Pagar la consulta</h3>
        <p class="pago-intro">
          Pagá por el medio que prefieras y después dejanos la referencia. La sala se abre cuando la clínica confirme el pago.
        </p>

        <div class="sec-tit">Elegí cómo pagar</div>
        <div class="card">
          <label v-for="c in cuentas" :key="c.id" class="item bloque mano">
            <div class="cab">
              <input :checked="cuentaElegida === c.id" type="radio" name="cta" :value="c.id" class="pago-radio" @change="elegirCuenta(c.id)" />
              <strong>{{ PAGO_NOMBRE[c.metodo] || c.metodo }}</strong>
              <span class="fecha">{{ c.moneda }}</span>
            </div>
            <div class="dato-grid pago-datos">
              <div v-for="[k, v] in datosDeCuenta(c).filter(([, v]) => v)" :key="k" class="dato">
                <dt>{{ k }}</dt>
                <dd class="fs-85">{{ v }}</dd>
              </div>
            </div>
            <p v-if="c.instrucciones" class="fs-80 mt-40">{{ c.instrucciones }}</p>
          </label>
        </div>

        <div v-if="cotizacion" class="aviso info fs-86">
          A pagar: <b>{{ montoTarifa({ precio: cotizacion.monto, moneda: cotizacion.moneda }) }}</b>
          <div v-if="detalleTasa(cotizacion)" class="fs-78 mt-15">{{ detalleTasa(cotizacion) }}</div>
        </div>
        <div v-else-if="errorCotizacion" class="aviso warn fs-86">{{ errorCotizacion }}</div>

        <div class="sec-tit">Confirmá tu pago</div>
        <div class="card">
          <div class="campo">
            <label>Monto que pagaste</label>
            <input v-model="monto" type="number" step="0.01" min="0" placeholder="30.00" />
          </div>
          <div class="campo">
            <label>Número de operación o referencia</label>
            <input v-model="referencia" placeholder="Ej.: 004512, o el correo desde el que enviaste" maxlength="120" />
          </div>
          <p class="pago-nota">Sin la referencia no se puede verificar el pago. Copiala tal cual te la dio tu banco o la app.</p>
          <div class="campo mt-50">
            <label>Comprobante (foto o PDF, opcional pero acelera la verificación)</label>
            <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" @change="onComprobante" />
          </div>
          <div v-if="mensaje" class="aviso err mt-50">{{ mensaje }}</div>
        </div>

        <button class="btn btn-full" :disabled="enviando" @click="enviar">{{ enviando ? 'Registrando…' : 'Registrar mi pago' }}</button>
        <button class="btn btn-fant btn-full mt-50" @click="cerrar">Cancelar</button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.pago-tit{font-family:var(--display);font-size:1.25rem}
.pago-tit-sep{margin-bottom:.4rem}
.pago-tit-sep2{margin-bottom:.3rem}
.pago-aviso-sep{margin:.6rem 0}
.pago-online-txt{font-size:.82rem;color:var(--gris);margin:.2rem 0 .6rem}
.pago-online-err{margin:.6rem 0 0;font-size:.82rem}
.pago-intro{font-size:.86rem;color:var(--gris);margin-bottom:.9rem}
.pago-radio{width:auto;margin-right:.5rem;accent-color:var(--verde)}
.pago-datos{margin-top:.55rem}
.pago-nota{font-size:.79rem;color:var(--gris)}
</style>
