<script setup lang="ts">
/**
 * "Suspensiones", "Pacientes" y "Crecimiento" — igual a los bloques
 * `admp-suspensiones`/`admp-pacientes`/`admp-crecer` de `loadAdmin()`
 * (index.html:9238-9265). Usan el periodo del filtro de arriba y se recargan
 * al aplicarlo.
 */
import { onMounted, ref, watch } from 'vue'
import { cargarDatosAnalitica } from '../api'
import type { DatosAnalitica } from '../analitica'
import { useAdministracion } from '../composables/useAdministracion'
import TarjetaBarras from './TarjetaBarras.vue'

defineProps<{ vista: 'suspensiones' | 'pacientes' | 'crecer' }>()
const { desde, hasta, versionRango } = useAdministracion()

const datos = ref<DatosAnalitica | null>(null)
const cargando = ref(true)
const error = ref(false)

async function cargar(): Promise<void> {
  cargando.value = true
  try {
    datos.value = await cargarDatosAnalitica({ desde: desde.value, hasta: hasta.value })
    error.value = false
  } catch {
    error.value = true
  } finally {
    cargando.value = false
  }
}

onMounted(cargar)
watch(versionRango, cargar)
</script>

<template>
  <div v-if="cargando && !datos" class="doc-empty">Cargando…</div>
  <div v-else-if="error" class="doc-empty">No se pudieron cargar los datos.</div>
  <template v-else-if="datos">
    <template v-if="vista === 'suspensiones'">
      <div class="kpi-grid">
        <div class="kpi"><div class="kpi-label">No-show</div><div class="kpi-value" :style="datos.suspensiones.pctNoShow > 15 ? 'color: var(--danger)' : ''">{{ datos.suspensiones.noshow }}</div><div class="kpi-sub">{{ datos.suspensiones.pctNoShow }}% de las citas</div></div>
        <div class="kpi"><div class="kpi-label">Canceladas</div><div class="kpi-value">{{ datos.suspensiones.canceladas }}</div><div class="kpi-sub">{{ datos.suspensiones.pctCancel }}% de las citas</div></div>
        <div class="kpi"><div class="kpi-label">Atendidas</div><div class="kpi-value ana-acento">{{ datos.suspensiones.atendidas }}</div><div class="kpi-sub">{{ datos.suspensiones.pctAtencion }}% de las citas</div></div>
        <div class="kpi"><div class="kpi-label">Total citas</div><div class="kpi-value">{{ datos.suspensiones.total }}</div></div>
      </div>
      <div class="dash-grid">
        <TarjetaBarras titulo="No-show por profesional" :filas="datos.suspensiones.noshowPorProfesional" />
        <TarjetaBarras titulo="Pacientes con más no-show" :filas="datos.suspensiones.pacientesConMasNoshow" />
      </div>
    </template>

    <template v-else-if="vista === 'pacientes'">
      <div class="kpi-grid">
        <div class="kpi"><div class="kpi-label">Pacientes registrados</div><div class="kpi-value">{{ datos.pacientes.registrados }}</div></div>
        <div class="kpi"><div class="kpi-label">Atendidos en el periodo</div><div class="kpi-value">{{ datos.pacientes.atendidos }}</div></div>
        <div class="kpi"><div class="kpi-label">Nuevos</div><div class="kpi-value ana-acento">{{ datos.pacientes.nuevos }}</div><div class="kpi-sub">Primera cita en el periodo</div></div>
        <div class="kpi"><div class="kpi-label">Recurrentes</div><div class="kpi-value">{{ datos.pacientes.recurrentes }}</div></div>
      </div>
      <div class="dash-grid">
        <TarjetaBarras titulo="Por sexo" :filas="datos.pacientes.porSexo" />
        <TarjetaBarras titulo="Por rango de edad" :filas="datos.pacientes.porEdad" />
        <TarjetaBarras titulo="Pacientes más frecuentes" :filas="datos.pacientes.masFrecuentes" />
      </div>
    </template>

    <template v-else>
      <div class="kpi-grid">
        <div class="kpi"><div class="kpi-label">Citas/mes (promedio)</div><div class="kpi-value">{{ datos.crecer.promedioMensual }}</div></div>
        <div class="kpi"><div class="kpi-label">Meses con datos</div><div class="kpi-value">{{ datos.crecer.mesesConDatos }}</div></div>
        <div class="kpi"><div class="kpi-label">Pacientes totales</div><div class="kpi-value">{{ datos.crecer.registrados }}</div></div>
      </div>
      <div class="dash-grid">
        <TarjetaBarras titulo="Evolución de citas por mes" :filas="datos.crecer.porMes" vertical />
        <TarjetaBarras titulo="Citas por día de semana" :filas="datos.crecer.porDiaSemana" />
      </div>
    </template>
  </template>
</template>

<style scoped>
.ana-acento{color:var(--accent)}
</style>
