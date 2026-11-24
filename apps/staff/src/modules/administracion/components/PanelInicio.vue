<script setup lang="ts">
/**
 * Pestaña "Inicio" del panel de dirección — igual al bloque `admp-inicio` de
 * `loadAdmin()` (index.html:9217-9234): 9 KPIs + 4 gráficos (citas por
 * estado, top profesionales, citas por día, citas por hora). Los `hbars()`/
 * `vbars()` del original arman un string de HTML; acá son las mismas clases
 * (`hbar-row`/`hbar-track`/`hbar-fill`/`vbars`/`vbar`) pero como template de
 * Vue con `v-for`, sin cambiar el resultado visual.
 */
import { computed } from 'vue'
import { fmtMoney } from '../helpers'
import type { DatosInicio } from '../types'

const props = defineProps<{ datos: DatosInicio | null; cargando: boolean }>()

const maxStatus = computed(() => Math.max(1, ...(props.datos?.statusRows.map((r) => r.value) ?? [1])))
const maxProf = computed(() => Math.max(1, ...(props.datos?.profRows.map((r) => r.value) ?? [1])))
const maxDay = computed(() => Math.max(1, ...(props.datos?.dayRows.map((r) => r.value) ?? [1])))
const maxHour = computed(() => Math.max(1, ...(props.datos?.hourRows.map((r) => r.value) ?? [1])))

function pct(v: number, max: number): number {
  return Math.round((v / max) * 100)
}
</script>

<template>
  <div v-if="cargando" class="doc-empty">Cargando…</div>
  <template v-else-if="datos">
    <div class="kpi-grid">
      <div class="kpi"><div class="kpi-label">Pacientes registrados</div><div class="kpi-value">{{ datos.kpis.pacientesRegistrados }}</div></div>
      <div class="kpi"><div class="kpi-label">Citas en el periodo</div><div class="kpi-value">{{ datos.kpis.citasPeriodo }}</div><div class="kpi-sub">{{ datos.kpis.atendidas }} atendidas · {{ datos.kpis.noshow }} no-show</div></div>
      <div class="kpi"><div class="kpi-label">Tasa de atención</div><div class="kpi-value ini-acento">{{ datos.kpis.pctAtencion }}%</div><div class="kpi-sub">{{ datos.kpis.atendidas }} de {{ datos.kpis.citasPeriodo }}</div></div>
      <div class="kpi"><div class="kpi-label">Tasa de no-show</div><div class="kpi-value" :style="datos.kpis.pctNoShow > 15 ? 'color: var(--danger)' : ''">{{ datos.kpis.pctNoShow }}%</div><div class="kpi-sub">{{ datos.kpis.noshow }} no asistieron</div></div>
      <div class="kpi"><div class="kpi-label">Pacientes atendidos</div><div class="kpi-value">{{ datos.kpis.pacientesAtendidos }}</div><div class="kpi-sub">{{ datos.kpis.pacNuevos }} nuevos · {{ datos.kpis.pacRecurrentes }} recurrentes</div></div>
      <div class="kpi"><div class="kpi-label">Consultas</div><div class="kpi-value">{{ datos.kpis.consultas }}</div></div>
      <div class="kpi"><div class="kpi-label">En urgencia ahora</div><div class="kpi-value">{{ datos.kpis.enUrgencia }}</div></div>
      <div class="kpi"><div class="kpi-label">Hospitalizados ahora</div><div class="kpi-value">{{ datos.kpis.hospitalizados }}</div></div>
      <div class="kpi"><div class="kpi-label">Ingresos netos</div><div class="kpi-value ini-acento">{{ fmtMoney(datos.kpis.ingresosNetos) }}</div><div class="kpi-sub">+{{ fmtMoney(datos.kpis.ingresos) }} · −{{ fmtMoney(datos.kpis.egresos) }}</div></div>
    </div>

    <div class="dash-grid">
      <div class="card">
        <div class="card-h">Citas por estado</div>
        <div class="card-c">
          <div v-if="!datos.statusRows.length" class="doc-empty">Sin datos en el periodo.</div>
          <div v-for="r in datos.statusRows" :key="r.label" class="hbar-row">
            <div class="ini-trunc">{{ r.label }}</div>
            <div class="hbar-track"><div class="hbar-fill" :style="{ width: pct(r.value, maxStatus) + '%', background: r.color || 'var(--primary)' }"></div></div>
            <div class="hbar-val">{{ r.value }}</div>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-h">Top profesionales (atendidas)</div>
        <div class="card-c">
          <div v-if="!datos.profRows.length" class="doc-empty">Sin datos en el periodo.</div>
          <div v-for="r in datos.profRows" :key="r.label" class="hbar-row">
            <div class="ini-trunc">{{ r.label }}</div>
            <div class="hbar-track"><div class="hbar-fill" :style="{ width: pct(r.value, maxProf) + '%', background: 'var(--primary)' }"></div></div>
            <div class="hbar-val">{{ r.value }}</div>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-h">Citas por día</div>
        <div class="card-c">
          <div v-if="!datos.dayRows.length" class="doc-empty">Sin datos.</div>
          <template v-else>
            <div class="vbars">
              <div v-for="(r, i) in datos.dayRows" :key="i" class="vbar" :title="`${r.label}: ${r.value}`" :style="{ height: pct(r.value, maxDay) + '%' }"></div>
            </div>
            <div class="vbars-x"><span>{{ datos.dayRows[0]?.label }}</span><span>{{ datos.dayRows.at(-1)?.label }}</span></div>
          </template>
        </div>
      </div>
      <div class="card">
        <div class="card-h">Citas por hora</div>
        <div class="card-c">
          <div v-if="!datos.hourRows.length" class="doc-empty">Sin datos.</div>
          <template v-else>
            <div class="vbars">
              <div v-for="(r, i) in datos.hourRows" :key="i" class="vbar" :title="`${r.label}: ${r.value}`" :style="{ height: pct(r.value, maxHour) + '%' }"></div>
            </div>
            <div class="vbars-x"><span>{{ datos.hourRows[0]?.label }}</span><span>{{ datos.hourRows.at(-1)?.label }}</span></div>
          </template>
        </div>
      </div>
    </div>
  </template>
</template>

<style scoped>
.ini-acento{color:var(--accent)}
.ini-trunc{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
</style>
