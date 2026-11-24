<script setup lang="ts">
/** "KPIs" — igual a `loadKpis()` de index.html:10404-10433: embudo de citas del periodo. */
import { computed, onMounted, ref, watch } from 'vue'
import { cargarEstadosCitas } from '../api'
import { calcularEmbudo } from '../analitica'
import { useAdministracion } from '../composables/useAdministracion'
import BarraProgreso from './BarraProgreso.vue'

const { desde, hasta, versionRango } = useAdministracion()
const citas = ref<Array<{ status: string; patient_id: string | null }>>([])
const cargando = ref(true)
const error = ref(false)
const e = computed(() => calcularEmbudo(citas.value))

async function cargar(): Promise<void> {
  cargando.value = true
  try {
    citas.value = await cargarEstadosCitas({ desde: desde.value, hasta: hasta.value })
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
  <div v-if="cargando && !citas.length" class="doc-empty">Cargando…</div>
  <div v-else-if="error" class="doc-empty">Error al cargar.</div>
  <template v-else>
    <div class="kpi-grid kpis-grid">
      <div class="kpi"><div class="kpi-label">Total citas</div><div class="kpi-value">{{ e.total }}</div></div>
      <div class="kpi"><div class="kpi-label">Atendidas</div><div class="kpi-value kpis-verde">{{ e.atendidas }}</div><div class="kpi-sub">{{ e.pct(e.atendidas) }}% del total</div></div>
      <div class="kpi"><div class="kpi-label">No-show</div><div class="kpi-value u-peligro">{{ e.noshow }}</div><div class="kpi-sub">{{ e.pct(e.noshow) }}% del total</div></div>
      <div class="kpi"><div class="kpi-label">Suspensiones</div><div class="kpi-value kpis-ambar">{{ e.canceladas }}</div><div class="kpi-sub">{{ e.pct(e.canceladas) }}% del total</div></div>
      <div class="kpi"><div class="kpi-label">Pacientes únicos</div><div class="kpi-value">{{ e.unicos }}</div></div>
    </div>
    <div class="card">
      <div class="card-h">Embudo de citas (del agendamiento a la atención)</div>
      <div class="card-c">
        <BarraProgreso v-for="x in e.embudo" :key="x.label" :label="x.label" :n="x.n" :total="e.total || 1" :color="x.color" />
      </div>
    </div>
    <div class="note note-info u-mt-14">
      Tasa de atención <b>{{ e.pct(e.atendidas) }}%</b> · Ausentismo <b>{{ e.pct(e.noshow) }}%</b> · Confirmación <b>{{ e.pctConfirmacion }}%</b>. Todo se calcula solo con los estados de las citas.
    </div>
  </template>
</template>

<style scoped>
.kpis-grid{margin-bottom:16px}
.kpis-verde{color:var(--c-green)}
.kpis-ambar{color:var(--c-amber)}
</style>
