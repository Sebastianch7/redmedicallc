<script setup lang="ts">
/** Igual a `renderDayView()` de index.html:2924-2977 (columna por profesional). */
import { computed } from 'vue'
import { PX_PER_MIN, TOP_PAD } from '../constants'
import { ymd } from '../fechaCalendario'
import ColumnaDia from './ColumnaDia.vue'
import type { Bloqueo, Cita, TramoHorario } from '../types'
import type { Professional } from '../../profesionales/types'

const props = defineProps<{
  day: Date
  citas: Cita[]
  filterProf: string
  professionals: Professional[]
  horarios: TramoHorario[]
  bloqueos: Bloqueo[]
  startHour: number
  totalMin: number
  gridH: number
}>()
const emit = defineEmits<{ 'click-hueco': [mins: number]; 'abrir-cita': [cita: Cita] }>()

const dayAppts = computed(() => props.citas.filter((a) => ymd(new Date(a.starts_at)) === ymd(props.day)))

interface Columna {
  id: string | null
  name: string
  color: string | null
}

const cols = computed<Columna[]>(() => {
  if (props.filterProf) {
    return props.professionals.filter((p) => p.id === props.filterProf).map((p) => ({ id: p.id, name: p.name, color: p.color }))
  }
  const withAppt = new Set(dayAppts.value.map((a) => a.professional_id).filter(Boolean))
  let ps = props.professionals.filter((p) => withAppt.has(p.id))
  if (ps.length === 0) ps = props.professionals.slice()
  const c: Columna[] = ps.map((p) => ({ id: p.id, name: p.name, color: p.color }))
  if (dayAppts.value.some((a) => !a.professional_id)) c.push({ id: null, name: 'Sin asignar', color: '#8d948e' })
  return c.length ? c : [{ id: null, name: 'Sin asignar', color: '#8d948e' }]
})

function citasDeColumna(c: Columna): Cita[] {
  return dayAppts.value.filter((a) => a.professional_id === c.id)
}

const gridCols = computed(() => `56px repeat(${cols.value.length}, minmax(150px, 1fr))`)
const minWidth = computed(() => Math.max(760, 56 + cols.value.length * 152) + 'px')

const gutterHoras = computed(() => {
  const horas: { top: number; texto: string; esCuarto: boolean }[] = []
  for (let m = 0; m <= props.totalMin; m += 15) {
    const hh = props.startHour + Math.floor(m / 60)
    const mm = m % 60
    horas.push({ top: m * PX_PER_MIN + TOP_PAD, texto: String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'), esCuarto: m % 60 !== 0 })
  }
  return horas
})
</script>

<template>
  <div class="cal" :style="{ minWidth }">
    <div class="cal-head" :style="{ gridTemplateColumns: gridCols }">
      <div class="corner"></div>
      <div v-for="c in cols" :key="c.id || 'sin-asignar'" class="dayhead prof-head">
        <div class="dot" :style="{ color: c.color || 'var(--primary)' }">●</div>
        <div class="pname" :title="c.name">{{ c.name }}</div>
      </div>
    </div>
    <div class="cal-body" :style="{ gridTemplateColumns: gridCols }">
      <div class="gutter" :style="{ height: gridH + 'px' }">
        <div v-for="h in gutterHoras" :key="h.top" class="hr" :class="{ 'hr-q': h.esCuarto }" :style="{ top: h.top + 'px' }">{{ h.texto }}</div>
      </div>
      <ColumnaDia
        v-for="c in cols"
        :key="c.id || 'sin-asignar'"
        :date="day"
        :prof-id="c.id"
        :citas="citasDeColumna(c)"
        :horarios="horarios"
        :bloqueos="bloqueos"
        :start-hour="startHour"
        :total-min="totalMin"
        :grid-h="gridH"
        @click-hueco="(mins) => emit('click-hueco', mins)"
        @abrir-cita="(cita) => emit('abrir-cita', cita)"
      />
    </div>
  </div>
</template>
