<script setup lang="ts">
/** "Balance hídrico del día" — igual a `loadFluid()`/`saveFluid()`/`delFluid()` de index.html:8602-8669. */
import { onMounted, watch } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { fmtDateTime } from '@redmedica/date-utils'
import type { Encuentro } from '@redmedica/domain-encuentro'
import { useBalanceHidrico } from '../composables/useBalanceHidrico'

const props = defineProps<{ enc: Encuentro }>()
const { registros, cargando, form, resumen, cargar, agregar, eliminar } = useBalanceHidrico()
const { toast } = useNotify()

onMounted(() => cargar(props.enc))
watch(
  () => props.enc.id,
  () => cargar(props.enc)
)

async function onAgregar(): Promise<void> {
  const r = await agregar(props.enc)
  if (!r.ok) {
    toast(r.error || 'No se pudo registrar', 'err')
    return
  }
  toast('Registrado', 'ok')
}

async function onEliminar(id: string): Promise<void> {
  await eliminar(props.enc, id)
}
</script>

<template>
  <div>
    <div class="row-2">
      <div class="field">
        <label>Tipo</label>
        <select v-model="form.kind">
          <option value="ingreso">Ingreso (suero, agua, medicación…)</option>
          <option value="egreso">Egreso (orina, drenaje, vómito…)</option>
        </select>
      </div>
      <div class="field"><label>Concepto</label><input v-model="form.concept" placeholder="Ej: suero fisiológico, diuresis…" /></div>
    </div>
    <div class="row-2">
      <div class="field"><label>Cantidad (ml)</label><input v-model="form.amount" inputmode="numeric" placeholder="ml" /></div>
      <div class="field bh-campo-btn"><button class="btn btn-primary u-ancho" @click="onAgregar">+ Registrar</button></div>
    </div>

    <div class="fb-cards bh-tarjetas">
      <div class="fb-card fb-in"><span>Ingresos</span><b>{{ resumen.ingreso }} ml</b></div>
      <div class="fb-card fb-out"><span>Egresos</span><b>{{ resumen.egreso }} ml</b></div>
      <div class="fb-card fb-bal"><span>Balance</span><b>{{ resumen.balance >= 0 ? '+' : '' }}{{ resumen.balance }} ml</b></div>
    </div>

    <div v-if="cargando" class="doc-empty">Cargando…</div>
    <div v-else-if="!registros.length" class="doc-empty">Sin registros hoy.</div>
    <table v-else class="hm-table">
      <thead>
        <tr>
          <th>Hora</th>
          <th>Tipo</th>
          <th>Concepto</th>
          <th>ml</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in registros" :key="r.id">
          <td>{{ fmtDateTime(r.measured_at) }}</td>
          <td><span :style="{ color: r.kind === 'ingreso' ? '#1c7a4a' : '#c85a3a' }">{{ r.kind === 'ingreso' ? 'Ingreso' : 'Egreso' }}</span></td>
          <td>{{ r.concept || '—' }}</td>
          <td>{{ r.amount_ml || '—' }}</td>
          <td><a class="mk-del" title="Eliminar" @click="onEliminar(r.id)">✕</a></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.bh-campo-btn{display:flex;align-items:flex-end}
.bh-tarjetas{margin:14px 0}
</style>
