<script setup lang="ts">
/** "Cirugías del paciente" — igual a `loadSurgeries()` de index.html:8534-8551. */
import { onMounted, watch } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { fmtDateTime } from '@redmedica/date-utils'
import type { Encuentro } from '@redmedica/domain-encuentro'
import { can } from '../../../core/roleAccess'
import { useCirugias } from '../composables/useCirugias'
import { SURG_ST, SURG_ST_COLOR } from '../constants'

const props = defineProps<{ enc: Encuentro }>()
const { cirugias, cargando, cargar, abrirEditar, marcarRealizada, eliminar } = useCirugias()
const { toast } = useNotify()

onMounted(() => cargar(props.enc))
watch(
  () => props.enc.id,
  () => cargar(props.enc)
)

async function onRealizada(id: string): Promise<void> {
  await marcarRealizada(props.enc, id)
  toast('Cirugía marcada como realizada', 'ok')
}

async function onEliminar(id: string): Promise<void> {
  if (!confirm('¿Eliminar esta cirugía?')) return
  await eliminar(props.enc, id)
  toast('Eliminada', 'ok')
}
</script>

<template>
  <div v-if="cargando" class="doc-empty">Cargando…</div>
  <div v-else-if="!cirugias.length" class="doc-empty">Sin cirugías registradas. Tocá "+ Programar cirugía".</div>
  <div v-for="s in cirugias" v-else :key="s.id" class="med-row">
    <div class="mr-main">
      <div class="mr-title">
        {{ s.procedure }}
        <span class="badge-st" :style="{ background: SURG_ST_COLOR[s.status], color: '#fff', padding: '1px 8px', borderRadius: '10px', fontSize: '11px' }">{{ SURG_ST[s.status] }}</span>
      </div>
      <div class="mr-sub">
        <template v-if="s.surgeon">Cirujano: {{ s.surgeon }} · </template>
        <template v-if="s.anesthesia">Anestesia: {{ s.anesthesia }} · </template>
        <template v-if="s.scheduled_at">Programada: {{ fmtDateTime(s.scheduled_at) }}</template>
        <template v-if="s.performed_at"> · Realizada: {{ fmtDateTime(s.performed_at) }}</template>
      </div>
      <div v-if="s.findings" class="mr-sub u-mt-3"><b>Hallazgos:</b> {{ s.findings }}</div>
      <div v-if="s.notes" class="mr-sub">{{ s.notes }}</div>
    </div>
    <div class="cir-acciones">
      <button v-if="s.status === 'programada'" class="btn btn-primary cir-btn" @click="onRealizada(s.id)">Realizada ✓</button>
      <button class="btn btn-ghost cir-btn" @click="abrirEditar(s.id)">Editar</button>
      <button v-if="can('eliminar')" class="btn btn-danger cir-btn-borrar" @click="onEliminar(s.id)">×</button>
    </div>
  </div>
</template>

<style scoped>
.cir-acciones{display:flex;gap:5px}
.cir-btn{padding:4px 9px}
.cir-btn-borrar{padding:4px 8px}
</style>
