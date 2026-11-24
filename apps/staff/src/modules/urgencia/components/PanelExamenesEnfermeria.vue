<script setup lang="ts">
/** Exámenes solicitados por el médico, vista de enfermería (solo lectura) — igual a `loadEnfExams()` de index.html:7623-7630. */
import { onMounted, watch } from 'vue'
import { fmtDateTime } from '@redmedica/date-utils'
import type { Encuentro } from '@redmedica/domain-encuentro'
import { useExamenesEnfermeria } from '../composables/useExamenesEnfermeria'

const props = defineProps<{ enc: Encuentro }>()
const { examenes, cargando, cargar } = useExamenesEnfermeria()

onMounted(() => cargar(props.enc))
watch(
  () => props.enc.id,
  () => cargar(props.enc)
)
</script>

<template>
  <div v-if="cargando" class="doc-empty">Cargando…</div>
  <div v-else-if="!examenes.length" class="doc-empty">Sin exámenes solicitados.</div>
  <div v-for="e in examenes" v-else :key="e.orderId + e.name" class="med-row">
    <div class="mr-main">
      <div class="mr-title">{{ e.name }}</div>
      <div class="mr-sub">{{ e.category || 'examen' }} · {{ fmtDateTime(e.createdAt) }}</div>
    </div>
  </div>
</template>
