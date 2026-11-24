<script setup lang="ts">
/** Una fila de la lista — igual al `.map()` de `cargarTeleconsultas()`, portal.html:2748-2781. */
import { computed } from 'vue'
import { fecha } from '@redmedica/date-utils'
import Icon from '../../../core/Icon.vue'
import { montoTarifa } from '../../../core/tarifa'
import { useVideollamada } from '../../../core/videollamada'
import { usePagoTeleconsulta } from '../../../core/pagoTeleconsulta'
import type { TeleconsultaCita } from '../composables/useTeleconsultas'

const props = defineProps<{ cita: TeleconsultaCita }>()
defineEmits<{ cancelar: [citaId: string] }>()

const { entrar } = useVideollamada()
const { abrir: abrirPago } = usePagoTeleconsulta()

const yaEmpezo = computed(() => new Date(props.cita.inicio) <= new Date())

const badge = computed<{ texto: string; clase: string } | null>(() => {
  const c = props.cita
  if (c.origen === 'doctoralia') return { texto: 'Reservada por Doctoralia', clase: '' }
  if (!c.requiere_pago) return null
  if (c.pago === 'confirmado') return { texto: 'Pagada', clase: 'ok' }
  if (c.pago === 'esperando') return { texto: 'Pago en verificación', clase: 'esp' }
  if (c.pago === 'rechazado') return { texto: 'Pago rechazado', clase: 'no' }
  return { texto: 'Falta pagar', clase: 'esp' }
})

const puedeEntrar = computed(() => !props.cita.requiere_pago || props.cita.pago === 'confirmado' || props.cita.origen === 'doctoralia')
</script>

<template>
  <div class="item">
    <div class="cab">
      <strong>{{ cita.medico || 'Profesional' }}</strong>
      <span v-if="badge" class="et2" :class="badge.clase">{{ badge.texto }}</span>
      <span class="fecha"><Icon name="agenda" :size="12" /> {{ fecha(cita.inicio, true) }}</span>
    </div>
    <p>
      <Icon name="video" :size="14" /> {{ cita.especialidad || '' }}{{ cita.clinica ? ' · ' + cita.clinica : '' }}{{ cita.ciudad ? ' · ' + cita.ciudad : '' }}
      <template v-if="cita.motivo"><br />{{ cita.motivo }}</template>
    </p>
    <div v-if="cita.precio && cita.requiere_pago" class="precio-prev teleco-precio">
      <span>Consulta</span> <b>{{ montoTarifa({ precio: cita.precio, moneda: cita.moneda || 'USD' }) }}</b>
      <span class="et-prev" :class="{ conv: !!cita.prevision }">{{ cita.prevision || 'Particular' }}</span>
    </div>
    <div v-if="cita.pago === 'rechazado' && cita.motivo_rechazo" class="aviso err teleco-rechazo">
      La clínica no pudo verificar tu pago: {{ cita.motivo_rechazo }}
    </div>
    <div class="acciones">
      <button v-if="puedeEntrar" class="btn btn-sm" @click="entrar(cita.cita_id)"><Icon name="video" :size="18" className="sm" /> Entrar</button>
      <button v-if="!puedeEntrar && cita.pago !== 'esperando'" class="btn btn-sm" @click="abrirPago(cita.cita_id, cita.clinica_id || '', cita.precio)">
        <Icon name="bajar" :size="18" className="sm" /> Pagar
      </button>
      <button v-if="!yaEmpezo && cita.origen !== 'doctoralia'" class="btn btn-fant btn-sm" @click="$emit('cancelar', cita.cita_id)">Cancelar</button>
    </div>
  </div>
</template>

<style scoped>
.teleco-precio{margin-top:.2rem}
.teleco-rechazo{margin:.5rem 0 0;font-size:.82rem}
</style>
