<script setup lang="ts">
/** Igual a estrellas(p, cuantas) en medicos.html:414-418. */
import EstrellasDe from './EstrellasDe.vue'

defineProps<{ puntaje?: number | null; cuantas?: number | null }>()
</script>

<template>
  <span v-if="!puntaje" class="estr-sin">Sin opiniones todavía</span>
  <div v-else class="est">
    <EstrellasDe :puntaje="puntaje" />
    {{ String(puntaje).replace('.', ',') }}
    <small>({{ cuantas }})</small>
  </div>
</template>

<style scoped>
.estr-sin{color:var(--tenue);font-size:13.5px}
</style>
