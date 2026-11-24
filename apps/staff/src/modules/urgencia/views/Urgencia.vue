<script setup lang="ts">
/**
 * Tablero de Urgencias — igual a `#view-urgencia`/`loadER()`/`renderERBoard()`
 * de index.html:1444-1465 y :6465-6535. El click en una fila abre `FichaER`
 * (igual a `openERFicha()`, index.html:6585+) con sus 7 pestañas completas.
 */
import { computed, onMounted } from 'vue'
import { titleCase } from '../../../core/titleCase'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'
import { usePacientes } from '../../pacientes/composables/usePacientes'
import { ageFromBirthdate, hm } from '@redmedica/date-utils'
import { useER } from '../composables/useER'
import { useIntakeUrgencia } from '../composables/useIntakeUrgencia'
import { useFichaER } from '../composables/useFichaER'
import { DISPO, ESI } from '../constants'
import { claseEspera, fmtDur, minutosEspera } from '../helpers'
import ModalIntakeUrgencia from '../components/ModalIntakeUrgencia.vue'
import FichaER from '../components/FichaER.vue'
import type { ErVisit, TriageLevel } from '../types'

const { cargarProfesionales } = useProfesionales()
const { cargarPacientes } = usePacientes()
const { fecha, busqueda, filtroEsi, cargando, cargar, toggleFiltroEsi, conteosPorEsi, filas } = useER()
const { abrir: abrirIntake } = useIntakeUrgencia()
const { abrir: abrirFicha } = useFichaER()

const NIVELES: Array<TriageLevel | 0> = [1, 2, 3, 4, 5, 0]

onMounted(async () => {
  await Promise.all([cargarProfesionales(), cargarPacientes()])
  await cargar()
})

const ahora = computed(() => new Date())

function esiColor(lv: TriageLevel | 0): string {
  return lv === 0 ? '#8d948e' : ESI[lv].color
}

function edad(v: ErVisit): number | null {
  return ageFromBirthdate(v.patients?.birthdate ?? null)
}

function espera(v: ErVisit): number {
  return minutosEspera(v, ahora.value)
}
</script>

<template>
  <div id="view-urgencia" class="urg-vista">
    <div class="toolbar">
      <div class="filter">
        <label>Fecha</label>
        <input v-model="fecha" type="date" @change="cargar" />
      </div>
      <input v-model="busqueda" class="search-input urg-buscar" placeholder="Buscar paciente…" autocomplete="off" />
      <div class="spacer"></div>
      <button class="btn btn-primary" @click="abrirIntake">+ Ingresar paciente</button>
      <button class="btn btn-ghost" @click="cargar">Actualizar</button>
    </div>

    <div class="esi-bar">
      <div v-for="lv in NIVELES" :key="lv" class="esi-chip" :class="{ active: filtroEsi === lv }" @click="toggleFiltroEsi(lv)">
        <div class="esi-dot" :style="{ background: esiColor(lv) }">{{ conteosPorEsi[lv] }}</div>
        <div>
          <div class="esi-name">{{ lv === 0 ? 'Sin categ.' : 'ESI ' + lv }}</div>
          <div v-if="lv !== 0" class="esi-sub">{{ ESI[lv].sub }}</div>
        </div>
      </div>
    </div>

    <div class="er-table-wrap">
      <table class="er-table">
        <thead>
          <tr>
            <th>Llegada</th>
            <th>Paciente</th>
            <th>ESI</th>
            <th>Edad</th>
            <th>Motivo</th>
            <th>Espera</th>
            <th>Box</th>
            <th>Médico</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="v in filas" :key="v.id" class="er-row" :data-estado="v.status" @click="abrirFicha(v.id)">
            <td>{{ hm(v.arrived_at) }}</td>
            <td class="er-trunc"><b>{{ v.patients?.name || '—' }}</b></td>
            <td>
              <span v-if="!v.triage_level" class="esi-badge urg-sin-cat">S/C</span>
              <span v-else class="esi-badge" :style="{ background: ESI[v.triage_level].color }">ESI {{ v.triage_level }}</span>
            </td>
            <td>{{ edad(v) ?? '—' }}</td>
            <td class="er-trunc" :title="v.chief_complaint || ''">{{ v.chief_complaint || '—' }}</td>
            <td><span class="wait" :class="claseEspera(espera(v))">{{ fmtDur(espera(v)) }}</span></td>
            <td>{{ v.box || '—' }}</td>
            <td class="er-trunc" :title="v.professionals ? titleCase(v.professionals.name) : ''">{{ v.professionals ? titleCase(v.professionals.name) : '—' }}</td>
            <td>
              <span v-if="v.status === 'finalizado'" class="pill-status">Finalizado{{ v.disposition ? ' → ' + (DISPO[v.disposition] || v.disposition) : '' }}</span>
              <span v-else-if="v.status === 'en_atencion'" class="pill-status urg-en-atencion">En atención</span>
              <span v-else-if="!v.triage_level" class="pill-status urg-pill-sin-cat">Sin categorizar</span>
              <span v-else class="pill-status">En espera</span>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-if="!cargando && !filas.length" class="list-empty">Sin pacientes en urgencia para esta fecha.</div>
    </div>

    <ModalIntakeUrgencia />
    <FichaER />
  </div>
</template>

<style scoped>
/* Mismos valores que #view-urgencia en style.css (que igual gana por ID). */
.urg-vista{flex:1;min-height:0;display:flex;flex-direction:column}
.urg-buscar{max-width:220px;margin:0}
.urg-sin-cat{background:#8d948e}
.urg-en-atencion{background:var(--primary-tint);color:var(--primary-dark);border-color:transparent}
.urg-pill-sin-cat{background:#f0f2f3}
</style>
