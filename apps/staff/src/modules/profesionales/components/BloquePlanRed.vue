<script setup lang="ts">
/**
 * Igual a `pintarPlanRed()`/`adherirAlPlan()`/`retirarDelPlan()` de
 * index.html:4183-4245. Adherir no es prender un interruptor: es aceptar
 * una tarifa, y queda fechado. Retirar no borra lo ya atendido (queda para
 * liquidar) — por eso el retiro pide confirmación pero no revierte nada.
 */
import { computed, ref } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import * as api from '../api'
import type { Professional } from '../types'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const props = defineProps<{ professional: Professional }>()
const emit = defineEmits<{ recargar: [] }>()

const { toast } = useNotify()

const adherido = computed(() => !!props.professional.acepta_consultas_red && (props.professional.tarifa_plan || 0) > 0)
const cuando = computed(() =>
  props.professional.tarifa_plan_acordada_at ? new Date(props.professional.tarifa_plan_acordada_at).toLocaleDateString('es') : '—'
)

const tarifa = ref('')
const moneda = ref('USD')
const error = ref<string | null>(null)
const procesando = ref(false)

async function onAdherir(): Promise<void> {
  error.value = null
  const t = parseFloat(tarifa.value)
  if (!(t > 0)) {
    error.value = 'Poné la tarifa que este profesional acepta cobrar.'
    return
  }
  if (!confirm(`¿Adherirlo al plan por ${moneda.value} ${t} por consulta?\n\nQueda registrado como un acuerdo con fecha de hoy.`)) return
  procesando.value = true
  const r = await api.adherirAlPlan(props.professional.id, t, moneda.value)
  procesando.value = false
  if (!r.ok) {
    error.value = r.error || 'No se pudo'
    return
  }
  toast('Adherido al plan', 'ok')
  emit('recargar')
}

async function onRetirar(): Promise<void> {
  if (!confirm('¿Retirarlo del plan? Deja de recibir pacientes con plan, pero lo que ya atendió sigue pendiente de liquidar.')) return
  procesando.value = true
  const r = await api.retirarDelPlan(props.professional.id)
  procesando.value = false
  if (!r.ok) {
    toast(r.error || 'No se pudo', 'err')
    return
  }
  toast('Retirado del plan', 'ok')
  emit('recargar')
}
</script>

<template>
  <div>
    <div v-if="adherido" class="note note-ok u-m-0">
      <b>Adherido al plan.</b>
      <div class="u-fs-125 u-mt-3">
        Acepta <b>{{ professional.tarifa_plan_moneda || 'USD' }} {{ professional.tarifa_plan }}</b> por consulta de un paciente con
        plan. Acordado el {{ cuando }}.
      </div>
    </div>
    <template v-if="adherido">
      <button class="btn plan-retirar" :disabled="procesando" @click="onRetirar">Retirar del plan</button>
      <div class="u-fs-12 u-suave u-mt-6">Retirarlo no borra lo que ya atendió: eso queda para liquidar.</div>
    </template>
    <template v-else>
      <NotaAyuda class="u-m-0">
        Los pacientes con plan pueden escribirle a profesionales que <b>nunca los atendieron</b>. Para eso el profesional tiene que
        aceptar antes una tarifa por consulta — RedMédica se la liquida después. Sin tarifa acordada no entra al plan.
      </NotaAyuda>
      <div class="row-2 u-mt-10">
        <div class="field"><label>Tarifa por consulta</label><input v-model="tarifa" type="number" step="0.01" min="0" placeholder="4.50" /></div>
        <div class="field">
          <label>Moneda</label>
          <select v-model="moneda">
            <option value="USD">Dólares</option>
            <option value="VES">Bolívares</option>
          </select>
        </div>
      </div>
      <div v-if="error" class="note note-err">{{ error }}</div>
      <button class="btn btn-primary" :disabled="procesando" @click="onAdherir">Adherir al plan</button>
    </template>
  </div>
</template>

<style scoped>
.plan-retirar{margin-top:9px}
</style>
