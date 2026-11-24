<script setup lang="ts">
/**
 * Una columna de día (vista semana: un día; vista día: un profesional) —
 * igual a la parte de `renderCalendar()`/`renderDayView()` que arma cada
 * `.daycol` (index.html:2710-2737 y :2955-2977), con el fantasma del
 * arrastre (`verFantasma()`, index.html:2835-2841) cuando el destino actual
 * del arrastre cae en esta columna, y el mismo aviso de `huecoBloqueado()`/
 * `avisarBloqueo()` (index.html:2578-2586) antes de abrir "Nueva cita" en un
 * hueco bloqueado — quedó pendiente en T4.agenda.1 hasta tener el modal de
 * horarios (T4.agenda.5) para poder mostrar bien de qué bloqueo se trata;
 * cerrado acá en T4.agenda.7.
 */
import { computed } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { PX_PER_MIN, TOP_PAD } from '../constants'
import { BLOQ_TIPO } from '../constants'
import { fondoColumna, huecoBloqueado, layoutDay } from '../layout'
import { isToday, ymd } from '../fechaCalendario'
import { useDragCita } from '../composables/useDragCita'
import type { Bloqueo, Cita, TramoHorario } from '../types'
import BloqueCita from './BloqueCita.vue'

const props = defineProps<{
  date: Date
  profId: string | null
  citas: Cita[]
  horarios: TramoHorario[]
  bloqueos: Bloqueo[]
  startHour: number
  totalMin: number
  gridH: number
}>()
const emit = defineEmits<{ 'click-hueco': [mins: number]; 'abrir-cita': [cita: Cita] }>()

const { drag } = useDragCita()

const fondo = computed(() => fondoColumna(props.horarios, props.bloqueos, props.profId, props.date, props.startHour, props.totalMin))
const filas = computed(() => layoutDay(props.citas))
const hoy = computed(() => isToday(props.date))
const lineaAhora = computed(() => {
  if (!hoy.value) return null
  const now = new Date()
  const mins = now.getHours() * 60 + now.getMinutes() - props.startHour * 60
  if (mins < 0 || mins > props.totalMin) return null
  return mins * PX_PER_MIN + TOP_PAD
})

const fechaYmd = computed(() => ymd(props.date))
/** Igual a `verFantasma()` — se pinta en la columna cuyo `data-date`/`data-prof-id` coincide con el destino actual del arrastre. */
const fantasma = computed(() => {
  const d = drag.value?.destino
  if (!d || !d.date || d.date !== fechaYmd.value) return null
  if ((d.profId || null) !== props.profId) return null
  return {
    top: (d.mins - props.startHour * 60) * PX_PER_MIN + TOP_PAD,
    height: (drag.value?.dur || 0) * PX_PER_MIN,
    texto: String(Math.floor(d.mins / 60)).padStart(2, '0') + ':' + String(d.mins % 60).padStart(2, '0'),
  }
})

/** Igual a `avisarBloqueo()` de index.html:2583-2586. */
function avisarBloqueo(b: Bloqueo): void {
  const { toast } = useNotify()
  toast('Ese horario está bloqueado — ' + (BLOQ_TIPO[b.tipo as keyof typeof BLOQ_TIPO] || b.tipo) + (b.motivo ? ': ' + b.motivo : '') + '. Elegí otro.', 'err')
}

function onClick(e: MouseEvent): void {
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const y = e.clientY - rect.top
  let mins = Math.round(y / PX_PER_MIN / 15) * 15 + props.startHour * 60
  mins = Math.max(props.startHour * 60, Math.min(mins, (props.startHour + props.totalMin / 60) * 60 - 15))
  const bq = huecoBloqueado(props.bloqueos, props.profId, props.date, mins)
  if (bq) {
    avisarBloqueo(bq)
    return
  }
  emit('click-hueco', mins)
}

const slotBg = 'repeating-linear-gradient(to bottom, var(--border) 0 1px, transparent 1px 30px)'
const hourBg = 'repeating-linear-gradient(to bottom, #c7d5cd 0 1px, transparent 1px 120px)'
</script>

<template>
  <div
    class="daycol"
    :class="{ today: hoy }"
    :style="{ height: gridH + 'px', backgroundImage: `${hourBg}, ${slotBg}`, backgroundPositionY: TOP_PAD + 'px' }"
    :data-date="fechaYmd"
    :data-prof-id="profId || ''"
    @click="onClick"
  >
    <div
      v-if="fondo.diaCerrado"
      class="cal-cerrado"
      :style="{
        position: 'absolute',
        left: 0,
        right: 0,
        top: TOP_PAD + 'px',
        height: totalMin * PX_PER_MIN + 'px',
        background: 'repeating-linear-gradient(45deg,rgba(150,163,177,.13) 0 6px,rgba(150,163,177,.06) 6px 12px)',
        pointerEvents: 'none',
        zIndex: 0,
      }"
    ></div>
    <div
      v-for="(f, i) in fondo.franjasCerradas"
      :key="'f' + i"
      class="cal-cerrado"
      :style="{
        position: 'absolute',
        left: 0,
        right: 0,
        top: f.top + 'px',
        height: f.height + 'px',
        background: 'repeating-linear-gradient(45deg,rgba(150,163,177,.13) 0 6px,rgba(150,163,177,.06) 6px 12px)',
        pointerEvents: 'none',
        zIndex: 0,
      }"
    ></div>
    <div
      v-for="(e, i) in fondo.etiquetas"
      :key="'e' + i"
      :style="{ position: 'absolute', left: '3px', top: e.top + 'px', fontSize: '10px', color: 'var(--ink-faint)', pointerEvents: 'none', zIndex: 1 }"
    >
      {{ e.texto }}
    </div>
    <div
      v-for="(b, i) in fondo.bloqueos"
      :key="'b' + i"
      class="cal-bloqueo"
      :style="{
        position: 'absolute',
        left: '1px',
        right: '1px',
        top: b.top + 'px',
        height: b.height + 'px',
        background: 'repeating-linear-gradient(45deg,rgba(176,65,62,.16) 0 7px,rgba(176,65,62,.07) 7px 14px)',
        border: '1px dashed rgba(176,65,62,.5)',
        borderRadius: '4px',
        zIndex: 1,
        pointerEvents: 'none',
        overflow: 'hidden',
      }"
    >
      <div class="col-bloqueo-txt">
        {{ BLOQ_TIPO[b.tipo as keyof typeof BLOQ_TIPO] || b.tipo }}{{ b.motivo ? ' · ' + b.motivo : '' }}
      </div>
    </div>

    <BloqueCita
      v-for="it in filas"
      :key="it.a.id"
      :cita="it.a"
      :col="it.col"
      :ncols="it.ncols"
      :start-hour="startHour"
      @abrir="emit('abrir-cita', it.a)"
    />

    <div v-if="lineaAhora !== null" class="now-line" :style="{ top: lineaAhora + 'px' }"></div>

    <div
      v-if="fantasma"
      :style="{
        position: 'absolute',
        left: '2px',
        right: '3px',
        top: fantasma.top + 'px',
        height: fantasma.height + 'px',
        border: '2px dashed var(--primary,#0f4d3d)',
        borderRadius: '6px',
        background: 'rgba(14,128,116,.12)',
        zIndex: 50,
        pointerEvents: 'none',
        fontSize: '11px',
        color: 'var(--primary,#0f4d3d)',
        fontWeight: 700,
        padding: '2px 5px',
      }"
    >
      {{ fantasma.texto }}
    </div>
  </div>
</template>

<style scoped>
.col-bloqueo-txt{font-size:10px;color:#8d3431;padding:2px 4px;font-weight:600}
</style>
