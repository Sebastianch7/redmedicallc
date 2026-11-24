<script setup lang="ts">
import NotaDev from './NotaDev.vue'
/**
 * Reemplaza, para un módulo entero, al patrón `core/proximamente.ts` (que
 * es para acciones puntuales dentro de una pantalla ya migrada) — acá el
 * módulo completo todavía no tiene vista propia. No hay equivalente en el
 * original: en `index.html` el módulo simplemente existe.
 */
defineProps<{ nombre: string }>()
</script>

<template>
  <div class="modp-caja">
    <div class="modp-titulo">{{ nombre }}</div>
    <p class="modp-texto">Esta sección no está disponible.</p>
    <NotaDev>Módulo sin vista propia en la app nueva (<code>{{ nombre }}</code>).</NotaDev>
  </div>
</template>

<style scoped>
.modp-caja{padding:40px 24px;max-width:560px;margin:0 auto;text-align:center}
.modp-titulo{font-family:var(--font-display);font-size:18px;font-weight:600;margin-bottom:10px}
.modp-texto{color:var(--ink-soft);font-size:13.5px;line-height:1.6}
</style>
