<script setup lang="ts">
/**
 * Avisos de la clínica: recordatorios de cita y mensajes de secretaría. Van
 * arriba de todo porque son la razón por la que el paciente abrió la app.
 * Igual a `bloqueAvisos()` de portal.html:1049-1075.
 */
import { computed } from 'vue'
import Icon from '../../../core/Icon.vue'
import { fecha } from '@redmedica/date-utils'
import { useEstadoPortal } from '../../../core/estado'
import { useInicio } from '../composables/useInicio'

const { avisos } = useEstadoPortal()
const { marcarAvisosLeidos } = useInicio()

const pendientes = computed(() => avisos.value.filter((a) => !a.leido))
</script>

<template>
  <template v-if="pendientes.length">
    <div v-for="(a, i) in pendientes" :key="i" class="aviso info avisos-fila">
      <Icon name="campana" :size="18" className="sm" class="avisos-ico" />
      <div class="crece">
        <div>{{ a.texto }}</div>
        <div class="avisos-meta">{{ a.clinica || '' }} · {{ fecha(a.cuando, true) }}</div>
      </div>
    </div>
    <button class="btn btn-fant btn-sm btn-full mb-85" @click="marcarAvisosLeidos">
      Entendido, no mostrar más
    </button>
  </template>
</template>

<style scoped>
.avisos-fila{display:flex;gap:.6rem;align-items:flex-start}
.avisos-ico{margin-top:.1rem}
.avisos-meta{font-size:.75rem;opacity:.75;margin-top:.25rem}
</style>
