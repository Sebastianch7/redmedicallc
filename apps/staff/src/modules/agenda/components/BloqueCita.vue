<script setup lang="ts">
/**
 * Un bloque de cita en la grilla — igual a `apptEl()`/`hacerArrastrable()`
 * de index.html:2773-2818: se puede hacer clic para abrir la cita, o
 * arrastrarla para reprogramarla (si el rol y el estado lo permiten).
 */
import { computed } from 'vue'
import { Icon } from '@redmedica/ui-kit'
import { hm } from '@redmedica/date-utils'
import { STATUS } from '../constants'
import { geometriaCita } from '../layout'
import { useDragCita } from '../composables/useDragCita'
import type { Cita } from '../types'

const props = defineProps<{ cita: Cita; col: number; ncols: number; startHour: number }>()
const emit = defineEmits<{ abrir: [] }>()

const { arrastrandoId, iniciar, puedeArrastrarse } = useDragCita()

const geom = computed(() => geometriaCita(props.cita, props.col, props.ncols, props.startHour))
const st = computed(() => STATUS[props.cita.status] || { label: props.cita.status, corto: props.cita.status, color: '#888' })
const pname = computed(() => props.cita.patients?.name || 'Sin paciente')
const prof = computed(() => props.cita.professionals?.name || '')
const titulo = computed(
  () => `${hm(props.cita.starts_at)}–${hm(props.cita.ends_at)} · ${pname.value}${prof.value ? ' · ' + prof.value : ''} · ${st.value.label}`
)
const atenuada = computed(() => props.cita.status === 'anulada' || props.cita.status === 'no_asistio')
const arrastrable = computed(() => puedeArrastrarse(props.cita))
const arrastrandoEste = computed(() => arrastrandoId.value === props.cita.id)

function onMousedown(ev: MouseEvent): void {
  iniciar(props.cita, ev)
}

function onClick(): void {
  // Igual a `if(!el._arrastrado) openAppointment(a)` (index.html:2797): un
  // arrastre que se acaba de soltar no debe además abrir el modal.
  if (arrastrandoId.value === props.cita.id) return
  emit('abrir')
}
</script>

<template>
  <div
    class="appt"
    :class="[cita.status, { narrow: ncols >= 2 }]"
    :title="titulo"
    :style="{
      top: geom.top + 'px',
      height: geom.height + 'px',
      left: geom.left,
      width: geom.width,
      right: 'auto',
      zIndex: geom.zIndex,
      background: st.color,
      borderLeftColor: st.color,
      color: '#fff',
      opacity: arrastrandoEste ? 0.65 : atenuada ? 0.55 : undefined,
      cursor: arrastrable ? (arrastrandoEste ? 'grabbing' : 'grab') : undefined,
    }"
    @mousedown="arrastrable ? onMousedown($event) : undefined"
    @click.stop="onClick"
  >
    <div class="a-name"
      ><Icon v-if="cita.is_telemedicine" name="video" :size="14" /><template v-if="cita.is_telemedicine"> </template
      ><template v-if="cita.sobrecupo">⊕ </template>{{ pname }}</div
    >
    <span class="a-badge bloque-badge">{{ st.corto || st.label }}</span>
  </div>
</template>

<style scoped>
.bloque-badge{background:rgba(255, 255, 255, 0.28)}
</style>
