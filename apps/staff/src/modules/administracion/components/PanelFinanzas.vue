<script setup lang="ts">
/**
 * "Finanzas" — igual al bloque `admp-finanzas`/`renderCaja()` de
 * `loadAdmin()` (index.html:9236-9248, :10613-10627). Usa el mismo rango
 * de fecha del toolbar de "Inicio" (`useAdministracion`), a diferencia de
 * "Diario" que siempre muestra hoy.
 */
import { computed, onMounted, watch } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { fmtDate } from '@redmedica/date-utils'
import { fmtMoney } from '../helpers'
import { PAY_LABELS } from '../constants'
import { useAdministracion } from '../composables/useAdministracion'
import { useFinanzas } from '../composables/useFinanzas'
import { useCaja } from '../composables/useCaja'
import ModalCaja from './ModalCaja.vue'
import type { CashMovement } from '../types'

const { desde, hasta } = useAdministracion()
const { datos, cargando, cargar } = useFinanzas()
const { abrir: abrirCaja, eliminar, versionCaja } = useCaja()
const { toast } = useNotify()

const maxCat = computed(() => Math.max(1, ...(datos.value?.catRows.map((r) => r.value) ?? [1])))
const maxCatEg = computed(() => Math.max(1, ...(datos.value?.catEgRows.map((r) => r.value) ?? [1])))

function pct(v: number, max: number): number {
  return Math.round((v / max) * 100)
}

function who(m: CashMovement): string {
  return [m.category, m.pay_method ? PAY_LABELS[m.pay_method] || m.pay_method : null, m.patients?.name, m.professionals?.name].filter(Boolean).join(' · ')
}

async function onEliminar(id: string): Promise<void> {
  if (!confirm('¿Eliminar este movimiento?')) return
  await eliminar(id)
  toast('Eliminado', 'ok')
  recargar()
}

function recargar(): void {
  void cargar({ desde: desde.value, hasta: hasta.value })
}

onMounted(recargar)
watch([desde, hasta, versionCaja], recargar)
</script>

<template>
  <div v-if="cargando" class="doc-empty">Cargando…</div>
  <template v-else-if="datos">
    <div class="kpi-grid">
      <div class="kpi"><div class="kpi-label">Ingresos</div><div class="kpi-value fin-kpi-ingreso">{{ fmtMoney(datos.ingresos) }}</div><div class="kpi-sub">Total del periodo</div></div>
      <div class="kpi"><div class="kpi-label">Egresos</div><div class="kpi-value u-peligro">{{ fmtMoney(datos.egresos) }}</div><div class="kpi-sub">Total del periodo</div></div>
      <div class="kpi"><div class="kpi-label">Balance neto</div><div class="kpi-value" :style="{ color: datos.neto >= 0 ? 'var(--accent)' : 'var(--danger)' }">{{ fmtMoney(datos.neto) }}</div><div class="kpi-sub">{{ datos.neto >= 0 ? 'Positivo' : 'Negativo' }}</div></div>
      <div class="kpi"><div class="kpi-label">Movimientos</div><div class="kpi-value">{{ datos.movimientos.length }}</div></div>
    </div>

    <div class="dash-grid">
      <div class="card">
        <div class="card-h">Ingresos por categoría</div>
        <div class="card-c">
          <div v-if="!datos.catRows.length" class="doc-empty">Sin datos en el periodo.</div>
          <div v-for="r in datos.catRows" :key="r.label" class="hbar-row">
            <div class="fin-etiqueta">{{ r.label }}</div>
            <div class="hbar-track"><div class="hbar-fill" :style="{ width: pct(r.value, maxCat) + '%' }"></div></div>
            <div class="hbar-val">{{ fmtMoney(r.value) }}</div>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-h">Egresos por categoría</div>
        <div class="card-c">
          <div v-if="!datos.catEgRows.length" class="doc-empty">Sin datos en el periodo.</div>
          <div v-for="r in datos.catEgRows" :key="r.label" class="hbar-row">
            <div class="fin-etiqueta">{{ r.label }}</div>
            <div class="hbar-track"><div class="hbar-fill" :style="{ width: pct(r.value, maxCatEg) + '%' }"></div></div>
            <div class="hbar-val">{{ fmtMoney(r.value) }}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="card u-mt-14">
      <div class="card-h u-fila u-entre">
        Caja · movimientos
        <button class="btn btn-primary fin-btn-registrar" @click="abrirCaja">+ Registrar movimiento</button>
      </div>
      <div class="card-c">
        <div v-if="!datos.movimientos.length" class="doc-empty">Sin movimientos en el periodo. Registrá el primero.</div>
        <div v-for="m in datos.movimientos.slice(0, 50)" :key="m.id" class="caja-row">
          <div>{{ fmtDate(m.moved_at) }}</div>
          <div>
            <b>{{ m.concept || (m.kind === 'ingreso' ? 'Ingreso' : 'Egreso') }}</b>
            <div v-if="who(m)" class="u-tenue u-fs-115">{{ who(m) }}</div>
          </div>
          <div class="caja-amt" :class="m.kind === 'ingreso' ? 'caja-in' : 'caja-out'">{{ m.kind === 'ingreso' ? '+' : '−' }}{{ m.currency === 'VES' ? 'Bs ' : '$' }}{{ fmtMoney(m.amount) }}</div>
          <button class="btn btn-danger fin-btn-x" @click="onEliminar(m.id)">×</button>
        </div>
      </div>
    </div>
  </template>

  <ModalCaja />
</template>

<style scoped>
.fin-kpi-ingreso{color:var(--accent)}
.fin-etiqueta{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fin-btn-registrar{padding:5px 12px}
.fin-btn-x{padding:3px 8px}
</style>
