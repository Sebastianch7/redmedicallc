<script setup lang="ts">
/** Documento de identidad con su tipo, según el país de la clínica (`core/pais.ts`). */
import { computed } from 'vue'
import { tiposDocumento } from '../core/pais'

const props = defineProps<{ numero: string; tipo: string; placeholder?: string }>()
const emit = defineEmits<{ 'update:numero': [valor: string]; 'update:tipo': [valor: string] }>()

const tipos = computed(() => tiposDocumento(undefined, props.tipo || null))
</script>

<template>
  <div class="campo-doc">
    <select :value="tipo" title="Tipo de documento" aria-label="Tipo de documento" @change="emit('update:tipo', ($event.target as HTMLSelectElement).value)">
      <option value="">Tipo…</option>
      <option v-for="t in tipos" :key="t.codigo" :value="t.codigo">{{ t.nombre }}</option>
    </select>
    <input :value="numero" :placeholder="placeholder || 'Número'" autocomplete="off" @input="emit('update:numero', ($event.target as HTMLInputElement).value)" />
  </div>
</template>

<style scoped>
.campo-doc {
  display: flex;
  gap: 6px;
  min-width: 0;
}
.campo-doc select {
  flex: 0 0 auto;
  width: 9.5em;
}
.campo-doc input {
  flex: 1;
  min-width: 0;
}
</style>
