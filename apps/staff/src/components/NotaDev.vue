<script setup lang="ts">
/**
 * Nota para el equipo de desarrollo: referencias a documentos internos,
 * qué falta migrar, cómo está conectado algo. El cliente final no la ve:
 * solo aparece con `pnpm dev` o en un build con `VITE_NOTAS_DEV=true`.
 */
const visible = import.meta.env.DEV || import.meta.env.VITE_NOTAS_DEV === 'true'
</script>

<template>
  <div v-if="visible" class="nota-dev" title="Solo visible en desarrollo (VITE_NOTAS_DEV)"><b>DEV</b> <slot /></div>
</template>

<style scoped>
.nota-dev {
  border: 1px dashed #b26a00;
  background: #fff8e8;
  color: #6b4400;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 12px;
  margin-bottom: 12px;
}
.nota-dev b {
  font-family: ui-monospace, monospace;
  font-size: 10.5px;
  background: #b26a00;
  color: #fff;
  border-radius: 4px;
  padding: 1px 5px;
  margin-right: 4px;
}
</style>
