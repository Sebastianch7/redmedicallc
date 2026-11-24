<script setup lang="ts">
/**
 * Igual a `#view-agenda` (index.html:1408-1442) + `renderCalendar()`. Con
 * arrastre (T4.agenda.2), tira de estados accionable (T4.agenda.3),
 * sobrecupo (T4.agenda.4) y "Buscar hueco"/"Horarios" (T4.agenda.5) ya
 * cubiertos. El buscador de pacientes (`pac-search-wrap`) abre la ficha
 * real desde T4.pac.1 — `ModalFichaPaciente` se monta en `App.vue` (no
 * acá), porque también se abre desde Control médico y desde cualquier
 * otro módulo, igual que `ModalPagos`/`ModalIngresoExistente`.
 */
import { computed, onMounted, ref, watchEffect } from 'vue'
import { tienePermiso } from '../../../core/roleAccess'
import { Icon, useNotify } from '@redmedica/ui-kit'
import { titleCase } from '../../../core/titleCase'
import { useEstadoStaff } from '../../../core/estado'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'
import { usePacientes } from '../../pacientes/composables/usePacientes'
import { useFichaPaciente } from '../../pacientes/composables/useFichaPaciente'
import { useAgenda } from '../composables/useAgenda'
import { useModalCita } from '../composables/useModalCita'
import { useBuscarHueco } from '../composables/useBuscarHueco'
import { useHorarios } from '../composables/useHorarios'
import { MONTHS, addDays, ymd } from '../fechaCalendario'
import VistaSemana from '../components/VistaSemana.vue'
import VistaDia from '../components/VistaDia.vue'
import ModalCita from '../components/ModalCita.vue'
import ModalSala from '../components/ModalSala.vue'
import ModalRecordarCita from '../components/ModalRecordarCita.vue'
import ModalBuscarHueco from '../components/ModalBuscarHueco.vue'
import ModalHorarios from '../components/ModalHorarios.vue'
import type { Cita } from '../types'

const { role, myProfId } = useEstadoStaff()
const { professionals, cargarProfesionales, abrir: abrirProfesionales } = useProfesionales()
const { pacientes, cargarPacientes } = usePacientes()
const { citas, weekStart, dayDate, calView, filterProf, horarios, bloqueos, sala, cargando, startHour, totalMin, gridH, computeGridRange, cargarCitas, navegar, elegirVista, irAHoy } =
  useAgenda()
const { abrir: abrirModalCita } = useModalCita()
const { abrir: abrirFichaPaciente } = useFichaPaciente()
const { abrir: abrirBuscarHueco } = useBuscarHueco()
const { abrir: abrirHorarios } = useHorarios()
const { toast } = useNotify()

const salaAbierta = ref(false)
const busquedaPaciente = ref('')
const busquedaAbierta = ref(false)

onMounted(async () => {
  await Promise.all([cargarProfesionales(), cargarPacientes()])
  if (!tienePermiso('agenda_todos') && myProfId.value) filterProf.value = myProfId.value
  await cargarCitas()
})

const weekLabel = computed(() => {
  const a = weekStart.value
  const b = addDays(a, 6)
  let txt: string
  if (a.getMonth() === b.getMonth()) txt = `${a.getDate()} – ${b.getDate()} ${MONTHS[a.getMonth()]} ${a.getFullYear()}`
  else txt = `${a.getDate()} ${MONTHS[a.getMonth()]} – ${b.getDate()} ${MONTHS[b.getMonth()]}`
  const prof = filterProf.value ? professionals.value.find((p) => p.id === filterProf.value)?.name || '' : ''
  return (prof ? prof + '  ·  ' : '') + txt
})
const dayLabel = computed(() => (dayDate.value || new Date()).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }))
const etiqueta = computed(() => (calView.value === 'day' ? dayLabel.value : weekLabel.value))

const citasFiltradasParaGrid = computed(() => citas.value.filter((a) => !filterProf.value || a.professional_id === filterProf.value))
watchEffect(() => computeGridRange(citasFiltradasParaGrid.value))

const esperando = computed(() => sala.value.filter((s) => s.estado === 'en_sala').length)
const masDe45 = computed(() => sala.value.some((s) => s.estado === 'en_sala' && (s.espera_min || 0) >= 45))

const resultadosBusqueda = computed(() => {
  const q = busquedaPaciente.value.trim().toLowerCase()
  if (q.length < 2) return []
  return pacientes.value.filter((p) => (p.name || '').toLowerCase().includes(q) || (p.document || '').toLowerCase().includes(q)).slice(0, 8)
})

function onClickHuecoSemana(date: Date, mins: number): void {
  abrirModalCita(null, { date: ymd(date), time: String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0'), professionalId: filterProf.value || undefined })
}
function onClickHuecoDia(mins: number): void {
  abrirModalCita(null, {
    date: ymd(dayDate.value || new Date()),
    time: String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0'),
    professionalId: filterProf.value || undefined,
  })
}
function abrirCita(cita: Cita): void {
  abrirModalCita(cita)
}
function onNuevaCita(): void {
  if (!professionals.value.length) {
    toast('Agregá un profesional primero', 'err')
    return
  }
  abrirModalCita(null, {})
}
/** Igual a `onclick="openPatientDetail('${p.id}','historia')"` de `pacSearchAgenda()`, index.html:2646 (T4.pac.1). */
function onAbrirFichaDesdeBusqueda(id: string): void {
  busquedaAbierta.value = false
  void abrirFichaPaciente(id, 'historia')
}
function onAbrirHorarios(): void {
  if (!professionals.value.length) {
    toast('Primero agregá un profesional.', 'err')
    return
  }
  abrirHorarios()
}
function cerrarBusquedaConRetraso(): void {
  setTimeout(() => {
    busquedaAbierta.value = false
  }, 200)
}
</script>

<template>
  <div id="view-agenda">
    <div class="toolbar">
      <div class="nav">
        <button class="icon-btn" title="Semana/día anterior" @click="navegar(-1)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15 6l-6 6 6 6" /></svg>
        </button>
        <button class="btn agenda-hoy" @click="irAHoy">Hoy</button>
        <button class="icon-btn" title="Semana/día siguiente" @click="navegar(1)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 6l6 6-6 6" /></svg>
        </button>
      </div>
      <div class="calview-toggle">
        <button class="calview-btn" :class="{ active: calView === 'day' }" @click="elegirVista('day')">Día</button>
        <button class="calview-btn" :class="{ active: calView === 'week' }" @click="elegirVista('week')">Semana</button>
      </div>
      <div class="week-label">{{ etiqueta }}</div>
      <div class="spacer"></div>
      <div class="filter">
        <label>Profesional</label>
        <select v-model="filterProf" :disabled="role === 'medico'">
          <option value="">Todos</option>
          <option v-for="p in professionals" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
      </div>
      <div class="pac-search-wrap agenda-busqueda">
        <input v-model="busquedaPaciente" placeholder="Buscar paciente por nombre o cédula" autocomplete="off" @focus="busquedaAbierta = true" @blur="cerrarBusquedaConRetraso" />
        <div v-if="busquedaAbierta && busquedaPaciente.trim().length >= 2" class="pac-search-dropdown">
          <div v-if="!resultadosBusqueda.length" class="pac-sr-empty">Sin resultados</div>
          <div v-for="p in resultadosBusqueda" :key="p.id" class="pac-sr-item" @mousedown="onAbrirFichaDesdeBusqueda(p.id)">
            <b>{{ titleCase(p.name || '') }}</b><span>{{ p.document || '—' }}</span>
          </div>
        </div>
      </div>
      <button class="btn btn-ghost agenda-sala" @click="salaAbierta = true">
        <Icon name="silla" :size="18" /> Sala de espera <b :style="masDe45 ? { color: '#b0413e' } : undefined">{{ esperando }}</b>
      </button>
      <button class="btn btn-ghost" title="¿Cuándo lo puede ver?" @click="abrirBuscarHueco"><Icon name="buscar" :size="18" /> Buscar hueco</button>
      <button class="btn btn-ghost" title="Horario de atención y bloqueos" @click="onAbrirHorarios"><Icon name="reloj" :size="18" /> Horarios</button>
      <button v-if="professionals.length" class="btn btn-primary" @click="onNuevaCita">+ Nueva cita</button>
    </div>

    <div class="cal-wrap">
      <VistaSemana
        v-if="calView === 'week'"
        :week-start="weekStart"
        :citas="citas"
        :filter-prof="filterProf"
        :horarios="horarios"
        :bloqueos="bloqueos"
        :start-hour="startHour"
        :total-min="totalMin"
        :grid-h="gridH"
        @click-hueco="onClickHuecoSemana"
        @abrir-cita="abrirCita"
      />
      <VistaDia
        v-else
        :day="dayDate"
        :citas="citas"
        :filter-prof="filterProf"
        :professionals="professionals"
        :horarios="horarios"
        :bloqueos="bloqueos"
        :start-hour="startHour"
        :total-min="totalMin"
        :grid-h="gridH"
        @click-hueco="onClickHuecoDia"
        @abrir-cita="abrirCita"
      />
      <div v-if="!cargando && !professionals.length" class="empty-hint">
        <div class="eh-card">
          <h3>Primero, agregá un profesional</h3>
          <p>Las citas se asignan a un profesional. Agregá al menos uno para empezar.</p>
          <button class="btn btn-primary" @click="abrirProfesionales">+ Agregar profesional</button>
        </div>
      </div>
    </div>

    <ModalCita />
    <ModalSala :open="salaAbierta" :sala="sala" @update:open="(v) => (salaAbierta = v)" />
    <ModalRecordarCita />
    <ModalBuscarHueco />
    <ModalHorarios />
  </div>
</template>

<style scoped>
.agenda-hoy{margin:0 4px}
.agenda-busqueda{position:relative}
.agenda-sala{margin-left:6px}
</style>
