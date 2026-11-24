<script setup lang="ts">
/**
 * Medicamentos del paciente, vista de enfermería (lectura + ejecución) — igual
 * a `loadEnfMeds()`/`setMedStatus()` de index.html:7602-7621 y :7775-7802.
 */
import { onMounted, watch } from 'vue'
import { Icon, useNotify } from '@redmedica/ui-kit'
import { fmtDateTime } from '@redmedica/date-utils'
import type { Encuentro } from '@redmedica/domain-encuentro'
import { titleCase } from '../../../core/titleCase'
import { useMedicamentosEnfermeria } from '../composables/useMedicamentosEnfermeria'

const props = defineProps<{ enc: Encuentro }>()
const { medicamentos, cargando, cargar, ejecutar } = useMedicamentosEnfermeria()
const { toast } = useNotify()

onMounted(() => cargar(props.enc))
watch(
  () => props.enc.id,
  () => cargar(props.enc)
)

async function onEjecutar(id: string, status: 'administrado' | 'pendiente'): Promise<void> {
  const r = await ejecutar(props.enc, id, status)
  if (r.mensaje) toast(r.mensaje, r.esError ? 'err' : 'ok')
}
</script>

<template>
  <div v-if="cargando" class="doc-empty">Cargando…</div>
  <div v-else-if="!medicamentos.length" class="doc-empty">Sin medicamentos indicados. El médico los carga en su indicación médica.</div>
  <div v-else class="pmn-tabla">
    <table class="hm-table meds-nurse">
      <thead>
        <tr>
          <th>Medicamento</th>
          <th>Frecuencia</th>
          <th>Profesional</th>
          <th>Ejecución</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="m in medicamentos" :key="m.id" :class="{ 'med-done': m.status === 'administrado' }">
          <td>
            <b>{{ m.medication }}</b>
            <br v-if="m.dose || m.route" />
            <span v-if="m.dose || m.route" class="mn-sub">{{ [m.dose ? 'Dosis: ' + m.dose : '', m.route ? 'Vía: ' + m.route : ''].filter(Boolean).join(' · ') }}</span>
            <br />
            <span class="mn-date"><Icon name="agenda" :size="11" /> {{ fmtDateTime(m.ordered_at) }}</span>
          </td>
          <td>{{ m.frequency || '—' }}</td>
          <td>{{ m.professionals ? titleCase(m.professionals.name) : '—' }}</td>
          <td>
            <span v-if="m.status === 'administrado'" class="mn-done">✓ {{ fmtDateTime(m.administered_at || '') }}</span>
            <span v-else class="mn-pend">Pendiente</span>
          </td>
          <td>
            <button v-if="m.status !== 'administrado'" class="btn btn-primary pmn-btn" @click="onEjecutar(m.id, 'administrado')">Ejecutar ✓</button>
            <button v-else class="btn btn-ghost pmn-btn" @click="onEjecutar(m.id, 'pendiente')">Deshacer</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.pmn-tabla{overflow:auto}
.pmn-btn{padding:4px 9px}
</style>
