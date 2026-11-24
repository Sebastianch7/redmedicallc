<script setup lang="ts">
/**
 * "Historial" — igual a `loadERHistorial()` de index.html:6987-7020: los
 * episodios previos del paciente (hospitalizaciones, urgencias, consultas),
 * sin contar la visita que se está mirando ahora. Sin los botones de
 * imprimir/ver-consulta de cada fila — dependen de pantallas que no existen
 * todavía (epicrisis, resumen de urgencia, ficha de consulta).
 *
 * Generalizado en T4.hosp.1 (recibe `patientId`/`currentId` por prop en vez
 * de depender de `useFichaER()`) para reusarse tal cual en la ficha de
 * Hospitalización — `useHistorialEr()` ya era genérico desde que se escribió
 * (solo toma ids, sin acoplarse a `Encuentro`), así que no hizo falta tocarlo.
 */
import { onMounted, watch } from 'vue'
import { fmtDate } from '@redmedica/date-utils'
import { titleCase } from '../../../core/titleCase'
import { useHistorialEr } from '../composables/useHistorialEr'
import type { EpisodioHistorial } from '../types'

const props = defineProps<{ patientId: string; currentId: string }>()
const { episodios, cargando, cargar } = useHistorialEr()

onMounted(() => cargar(props.patientId, props.currentId))
watch(
  () => props.currentId,
  () => cargar(props.patientId, props.currentId)
)

const SECCIONES: Array<{ tipo: EpisodioHistorial['tipo']; titulo: string }> = [
  { tipo: 'H', titulo: 'Hospitalizaciones' },
  { tipo: 'U', titulo: 'Urgencias' },
  { tipo: 'C', titulo: 'Centro médico (consultas)' },
]

function filasDe(tipo: EpisodioHistorial['tipo']): EpisodioHistorial[] {
  return episodios.value.filter((e) => e.tipo === tipo)
}
</script>

<template>
  <div class="er-pane">
    <div v-if="cargando" class="doc-empty">Cargando…</div>
    <template v-else>
      <div v-for="sec in SECCIONES" :key="sec.tipo" class="hist-win">
        <div class="hist-win-h">{{ sec.titulo }} · Cantidad: {{ filasDe(sec.tipo).length }}</div>
        <div class="hist-win-b">
          <div v-if="!filasDe(sec.tipo).length" class="doc-empty his-vacio">Sin registros.</div>
          <table v-else class="hist-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Diagnóstico</th>
                <th>Médico</th>
                <th>Especialidad</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in filasDe(sec.tipo).slice(0, 30)" :key="r.id">
                <td class="ht-date">{{ r.fecha ? fmtDate(r.fecha) : '—' }}</td>
                <td>{{ r.diagnostico || '—' }}</td>
                <td class="ht-med">{{ r.profesional ? titleCase(r.profesional.name) : '—' }}</td>
                <td class="ht-med">{{ r.profesional?.specialty || '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.his-vacio{padding:8px 4px}
</style>
