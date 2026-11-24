<script setup lang="ts">
/** Igual a la rama semana de `renderCalendar()` (index.html:2676-2745, sin `renderProfTabs()` — ver nota de `Sidebar`/hallazgo en SPRINT.md). */
import { computed } from 'vue'
import { PX_PER_MIN, TOP_PAD } from '../constants'
import { addDays, DOW, isToday, ymd } from '../fechaCalendario'
import ColumnaDia from './ColumnaDia.vue'
import type { Bloqueo, Cita, TramoHorario } from '../types'

const props = defineProps<{
  weekStart: Date
  citas: Cita[]
  filterProf: string
  horarios: TramoHorario[]
  bloqueos: Bloqueo[]
  startHour: number
  totalMin: number
  gridH: number
}>()
const emit = defineEmits<{ 'click-hueco': [date: Date, mins: number]; 'abrir-cita': [cita: Cita] }>()

const dias = computed(() => Array.from({ length: 7 }, (_, i) => addDays(props.weekStart, i)))
const citasFiltradas = computed(() => props.citas.filter((a) => !props.filterProf || a.professional_id === props.filterProf))

function citasDelDia(d: Date): Cita[] {
  return citasFiltradas.value.filter((a) => ymd(new Date(a.starts_at)) === ymd(d))
}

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
  <div class="cal sem-cal">
    <div class="cal-head sem-grilla">
      <div class="corner"></div>
      <div v-for="(d, i) in dias" :key="ymd(d)" class="dayhead" :class="{ today: isToday(d) }">
        <div class="dow">{{ DOW[i] }}</div>
        <div class="dnum">{{ d.getDate() }}</div>
      </div>
    </div>
    <div class="cal-body sem-grilla">
      <div class="gutter" :style="{ height: gridH + 'px' }">
        <div v-for="h in gutterHoras" :key="h.top" class="hr" :class="{ 'hr-q': h.esCuarto }" :style="{ top: h.top + 'px' }">{{ h.texto }}</div>
      </div>
      <ColumnaDia
        v-for="d in dias"
        :key="ymd(d)"
        :date="d"
        :prof-id="filterProf || null"
        :citas="citasDelDia(d)"
        :horarios="horarios"
        :bloqueos="bloqueos"
        :start-hour="startHour"
        :total-min="totalMin"
        :grid-h="gridH"
        @click-hueco="(mins) => emit('click-hueco', d, mins)"
        @abrir-cita="(c) => emit('abrir-cita', c)"
      />
    </div>
  </div>
</template>

<style scoped>
.sem-cal{min-width:760px}
.sem-grilla{grid-template-columns:56px repeat(7, minmax(96px, 1fr))}
</style>
