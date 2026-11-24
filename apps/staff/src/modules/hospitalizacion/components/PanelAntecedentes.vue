<script setup lang="ts">
/** "Antecedentes" (sub-pestaña de "Evolución médica") — igual a index.html:8336-8355. */
import { onMounted } from 'vue'
import { ANT_KINDS } from '../constants'
import { useAntecedentesAdm } from '../composables/useAntecedentesAdm'

const props = defineProps<{ patientId: string }>()
const { antecedentes, cargando, form, cargar, agregar, eliminar } = useAntecedentesAdm()

onMounted(() => cargar(props.patientId))
</script>

<template>
  <div class="panel">
    <div class="panel-h">Antecedentes</div>
    <div class="panel-c">
      <div class="ant-form">
        <div class="ant-field">
          <label>Tipo</label>
          <select v-model="form.kind">
            <option v-for="(v, k) in ANT_KINDS" :key="k" :value="k">{{ v }}</option>
          </select>
        </div>
        <div class="ant-field"><label>Título</label><input v-model="form.title" placeholder="Ej: Penicilina, HTA, Apendicectomía…" /></div>
        <div class="ant-field pa-obs"><label>Observaciones</label><input v-model="form.observations" placeholder="Detalle (opcional)" /></div>
        <button class="ant-add" title="Agregar" @click="agregar(patientId)">+</button>
      </div>
      <div v-if="cargando" class="doc-empty">Cargando…</div>
      <div v-else-if="!antecedentes.length" class="doc-empty">Sin antecedentes registrados.</div>
      <table v-else class="hm-table">
        <thead>
          <tr>
            <th>Tipo</th>
            <th>Título</th>
            <th>Observaciones</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in antecedentes" :key="a.id">
            <td><b>{{ ANT_KINDS[a.kind] || a.kind }}</b></td>
            <td>{{ a.title || '—' }}</td>
            <td>{{ a.observations || '—' }}</td>
            <td><a class="mk-del" title="Eliminar" @click="eliminar(patientId, a.id)">✕</a></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.pa-obs{flex:2}
</style>
