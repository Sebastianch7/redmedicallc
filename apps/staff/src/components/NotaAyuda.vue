<script setup lang="ts">
/**
 * Texto de ayuda fijo de una pantalla (qué es, cómo se usa). Oculto para el
 * cliente: solo aparece en un build con `VITE_AYUDAS=true`. Los avisos que
 * dependen del caso (estados, alertas, errores) siguen con `.note` a la vista.
 */
const visible = import.meta.env.VITE_AYUDAS === 'true'
</script>

<template>
  <div v-if="visible" class="note note-info"><slot /></div>
</template>
