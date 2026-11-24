<script setup lang="ts">
/**
 * Signos vitales de un encuentro — igual a `loadVitals()`/`addVital()`/
 * `deleteVital()`/`vitalsChart()` de index.html:7138-7227. Compartido entre
 * el Categorizador (editable) y, más adelante, "Dato médico" (solo lectura,
 * `readOnly`) y Enfermería.
 */
import { onMounted, watch } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { fmtDateTime } from '@redmedica/date-utils'
import type { Encuentro } from '@redmedica/domain-encuentro'
import { useVitales } from '../composables/useVitales'
import { presionArterialMedia, seriesVitales } from '../helpers'

const props = defineProps<{ enc: Encuentro; readOnly?: boolean }>()
const { vitales, cargando, form, cargar, agregar, eliminar } = useVitales()
const { toast } = useNotify()

onMounted(() => cargar(props.enc))
watch(
  () => props.enc.id,
  () => cargar(props.enc)
)

async function onAgregar(): Promise<void> {
  const r = await agregar(props.enc)
  if (r.ok) toast('Signos vitales registrados', 'ok')
  else toast(r.error || 'No se pudo registrar', 'err')
}

async function onEliminar(id: string): Promise<void> {
  await eliminar(props.enc, id)
}
</script>

<template>
  <div v-if="cargando" class="doc-empty">Cargando…</div>
  <template v-else>
    <div v-if="readOnly" class="note note-info pvi-aviso">Los signos vitales los registra enfermería en la categorización.</div>
    <template v-else>
      <div class="section-label">Registrar signos vitales</div>
      <div class="vitals-add">
        <div class="field"><label>PA sist.</label><input v-model="form.pas" inputmode="numeric" placeholder="mmHg" /></div>
        <div class="field"><label>PA diast.</label><input v-model="form.pad" inputmode="numeric" placeholder="mmHg" /></div>
        <div class="field"><label>FC</label><input v-model="form.fc" inputmode="numeric" placeholder="lpm" /></div>
        <div class="field"><label>SatO₂</label><input v-model="form.spo2" inputmode="numeric" placeholder="%" /></div>
        <div class="field"><label>FR</label><input v-model="form.fr" inputmode="numeric" placeholder="rpm" /></div>
        <div class="field"><label>T°</label><input v-model="form.temp" inputmode="decimal" placeholder="°C" /></div>
        <div class="field"><label>Peso</label><input v-model="form.peso" inputmode="decimal" placeholder="kg" /></div>
        <div class="field"><label>EVA</label><input v-model="form.eva" inputmode="numeric" placeholder="0-10" /></div>
      </div>
      <button class="btn btn-primary" @click="onAgregar">Registrar toma</button>
    </template>

    <template v-if="seriesVitales(vitales).length">
      <div class="section-label pvi-seccion">Evolución</div>
      <div class="vs-charts">
        <div v-for="s in seriesVitales(vitales)" :key="s.label" class="vs-spark">
          <div class="vs-spark-h">
            <span>{{ s.label }}</span>
            <b :style="{ color: s.color }">{{ s.ultimo }}{{ s.unit }}</b>
          </div>
          <svg viewBox="0 0 260 52" width="100%" height="52" preserveAspectRatio="none">
            <path :d="s.d" fill="none" :stroke="s.color" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
          </svg>
          <div class="vs-spark-mm">mín {{ s.min }}{{ s.unit }} · máx {{ s.max }}{{ s.unit }}</div>
        </div>
      </div>
    </template>

    <div class="section-label pvi-seccion">Registros</div>
    <div v-if="!vitales.length" class="doc-empty">Sin registros de signos vitales.</div>
    <div v-else class="pvi-tabla">
      <table class="vs-table">
        <thead>
          <tr>
            <th>Hora</th>
            <th>PAS</th>
            <th>PAD</th>
            <th>PAM</th>
            <th>FC</th>
            <th>SAT</th>
            <th>T°</th>
            <th>FR</th>
            <th>Peso</th>
            <th>EVA</th>
            <th v-if="!readOnly"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="x in vitales" :key="x.id">
            <td>{{ fmtDateTime(x.measured_at) }}</td>
            <td>{{ x.bp_systolic ?? '—' }}</td>
            <td>{{ x.bp_diastolic ?? '—' }}</td>
            <td>{{ presionArterialMedia(x.bp_systolic, x.bp_diastolic) ?? '—' }}</td>
            <td>{{ x.heart_rate ?? '—' }}</td>
            <td>{{ x.spo2 ?? '—' }}</td>
            <td>{{ x.temperature ?? '—' }}</td>
            <td>{{ x.resp_rate ?? '—' }}</td>
            <td>{{ x.weight_kg ?? '—' }}</td>
            <td>{{ x.pain_eva ?? '—' }}</td>
            <td v-if="!readOnly"><button class="btn btn-danger pvi-btn-borrar" @click="onEliminar(x.id)">×</button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </template>
</template>

<style scoped>
.pvi-aviso{margin-bottom:4px}
.pvi-seccion{margin-top:18px}
.pvi-tabla{overflow:auto}
.pvi-btn-borrar{padding:3px 8px}
</style>
