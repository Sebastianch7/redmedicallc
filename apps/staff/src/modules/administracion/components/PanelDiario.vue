<script setup lang="ts">
/**
 * "Diario" — igual al bloque `admp-diario` de `loadAdmin()`
 * (index.html:9250-9261). Siempre las citas de *hoy*, sin usar el filtro de
 * fecha del toolbar (a diferencia de "Inicio"/"Finanzas").
 */
import { computed, onMounted } from 'vue'
import { hm } from '@redmedica/date-utils'
import { STATUS } from '../../agenda/constants'
import { ymd } from '../../agenda/fechaCalendario'
import { useDiario } from '../composables/useDiario'

const { datos, citas, cargando, cargar } = useDiario()

const maxStatus = computed(() => Math.max(1, ...(datos.value?.statusRows.map((r) => r.value) ?? [1])))
const hoyLabel = computed(() => ymd(new Date()).split('-').reverse().join('/'))

function pct(v: number, max: number): number {
  return Math.round((v / max) * 100)
}

onMounted(cargar)
</script>

<template>
  <div v-if="cargando" class="doc-empty">Cargando…</div>
  <template v-else-if="datos">
    <div class="kpi-grid">
      <div class="kpi"><div class="kpi-label">Citas hoy</div><div class="kpi-value">{{ datos.citasHoy }}</div></div>
      <div class="kpi"><div class="kpi-label">Atendidas hoy</div><div class="kpi-value dia-acento">{{ datos.atendidasHoy }}</div></div>
      <div class="kpi"><div class="kpi-label">Agendadas / confirmadas</div><div class="kpi-value">{{ datos.agendadasConfirmadas }}</div></div>
      <div class="kpi"><div class="kpi-label">No-show hoy</div><div class="kpi-value" :style="datos.noShowHoy > 0 ? 'color: var(--danger)' : ''">{{ datos.noShowHoy }}</div></div>
    </div>

    <div class="dash-grid">
      <div class="card">
        <div class="card-h">Estado de las citas de hoy</div>
        <div class="card-c">
          <div v-if="!datos.statusRows.length" class="doc-empty">Sin datos en el periodo.</div>
          <div v-for="r in datos.statusRows" :key="r.label" class="hbar-row">
            <div class="dia-trunc">{{ r.label }}</div>
            <div class="hbar-track"><div class="hbar-fill" :style="{ width: pct(r.value, maxStatus) + '%', background: r.color || 'var(--primary)' }"></div></div>
            <div class="hbar-val">{{ r.value }}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="card u-mt-14">
      <div class="card-h">Agenda de hoy · {{ hoyLabel }}</div>
      <div class="card-c">
        <div v-if="!citas.length" class="doc-empty">Sin citas para hoy.</div>
        <div v-for="(a, i) in citas" :key="i" class="caja-row dia-fila">
          <div>{{ hm(a.starts_at) }}</div>
          <div>{{ a.patients?.name || '—' }}</div>
          <div class="u-suave">{{ a.professionals?.name || '—' }}</div>
          <div><span class="a-badge" :style="{ background: STATUS[a.status]?.color || '#888', color: '#fff', padding: '2px 8px', borderRadius: '10px', fontSize: '11px' }">{{ STATUS[a.status]?.label || a.status }}</span></div>
        </div>
      </div>
    </div>
  </template>
</template>

<style scoped>
.dia-acento{color:var(--accent)}
.dia-trunc{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dia-fila{grid-template-columns:64px 1fr 1fr auto}
</style>
