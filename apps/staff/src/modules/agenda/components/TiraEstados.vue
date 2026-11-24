<script setup lang="ts">
/**
 * El día del paciente, en botones — igual a `tiraEstados()` de
 * index.html:3141-3182. En vez de un desplegable donde se puede poner
 * cualquier cosa, se ve dónde está la cita y qué sigue.
 */
import { computed } from 'vue'
import { hm } from '@redmedica/date-utils'
import { tienePermiso } from '../../../core/roleAccess'
import { STATUS, ST_SIGUIENTE, ST_SOLO_CLINICO } from '../constants'
import type { Cita, EstadoCita } from '../types'

const props = defineProps<{ cita: Cita }>()
const emit = defineEmits<{ cambiar: [estado: EstadoCita] }>()

const ORDEN: EstadoCita[] = ['agendada', 'confirmada', 'en_sala', 'en_atencion', 'atendida']

const actual = computed(() => props.cita.status || 'agendada')
const st = computed(() => STATUS[actual.value] || { label: actual.value, corto: actual.value, color: '#888' })
const iActual = computed(() => ORDEN.indexOf(actual.value))

const linea = computed(() =>
  ORDEN.map((k, i) => ({
    key: k,
    hecho: iActual.value >= 0 && i <= iActual.value,
    corto: STATUS[k].corto,
    color: STATUS[k].color,
    actualLinea: i === iActual.value,
  }))
)

const posibles = computed(() => {
  return (ST_SIGUIENTE[actual.value] || []).filter((k) => {
    if (ST_SOLO_CLINICO.includes(k)) return tienePermiso('clinico_datos')
    return tienePermiso('agenda_gestionar')
  })
})

const espera = computed(() => {
  if (!props.cita.arrived_at || props.cita.attended_at) return null
  return Math.round((Date.now() - new Date(props.cita.arrived_at).getTime()) / 60000)
})

function esRojo(k: EstadoCita): boolean {
  return k === 'anulada' || k === 'no_asistio'
}
</script>

<template>
  <div class="field">
    <label>Estado de la cita</label>
    <div class="tira-caja">
      <div class="u-fila u-gap-10 u-mb-12">
        <span class="pill-status" :style="{ color: '#fff', background: st.color }">{{ st.label }}</span>
        <span v-if="espera !== null" class="u-fs-12" :style="{ color: espera >= 45 ? '#b0413e' : 'var(--ink-soft)' }">
          Esperando hace <b>{{ espera }} min</b>
        </span>
        <span v-if="cita.attended_at" class="u-fs-12 u-suave">Entró {{ hm(cita.attended_at) }}</span>
      </div>
      <div class="tira-linea">
        <div v-for="p in linea" :key="p.key" class="tira-paso">
          <div class="tira-barra" :style="{ background: p.hecho ? p.color : 'var(--border,#e0e2dc)' }"></div>
          <div
            class="tira-etiqueta"
            :style="{ color: p.hecho ? 'var(--ink,#222)' : 'var(--ink-faint,#8d948e)', fontWeight: p.actualLinea ? 700 : 400 }"
          >
            {{ p.corto }}
          </div>
        </div>
      </div>
      <div v-if="posibles.length" class="u-flex u-gap-8 u-wrap">
        <button
          v-for="k in posibles"
          :key="k"
          type="button"
          class="btn"
          :class="esRojo(k) ? 'btn-ghost' : 'btn-primary'"
          :style="esRojo(k) ? { color: STATUS[k].color } : { background: STATUS[k].color, borderColor: STATUS[k].color }"
          @click="emit('cambiar', k)"
        >
          {{ STATUS[k].label }}
        </button>
      </div>
      <div v-else class="u-fs-12 u-tenue">No hay nada más que marcar en esta cita.</div>
    </div>
  </div>
</template>

<style scoped>
.tira-caja{border:1px solid var(--border, #e0e2dc);border-radius:10px;padding:12px 14px}
.tira-linea{display:flex;gap:5px;margin-bottom:14px}
.tira-paso{flex:1;text-align:center;position:relative}
.tira-barra{height:4px;border-radius:2px}
.tira-etiqueta{font-size:10px;margin-top:5px}
</style>
