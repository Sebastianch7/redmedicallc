<script setup lang="ts">
/**
 * Marcador temporal para las secciones que todavía no migraron en esta
 * Fase 3 (ver SPRINT.md, orden de módulos). `portal.html` sigue sirviendo
 * esto en producción hasta que cada módulo tenga su propio corte de
 * tráfico — este placeholder solo existe para que la navegación de la app
 * nueva no quede rota mientras se migra módulo a módulo.
 */
defineProps<{ nombre: string }>()
</script>

<template>
  <div class="vacio">
    <span class="ic">🚧</span>
    <b>{{ nombre }}</b> no está disponible por ahora.
  </div>
</template>
