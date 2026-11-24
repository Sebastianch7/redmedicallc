<script setup lang="ts">
/**
 * Igual a `estrellasDe()` de portal.html:2386-2396 (idéntica a la de
 * medicos.html, duplicada deliberadamente en cada app — ver EstrellasDe.vue
 * de `apps/directorio`): un 4,5 se dibuja con media estrella, nunca
 * redondeado para arriba o abajo.
 */
const props = defineProps<{ puntaje?: number | null }>()

function nivel(i: number): 'llena' | 'media' | 'vacia' {
  const n = Number(props.puntaje) || 0
  if (n >= i) return 'llena'
  if (n >= i - 0.5) return 'media'
  return 'vacia'
}
</script>

<template>
  <template v-for="i in 5" :key="i">
    <span v-if="nivel(i) === 'llena'">★</span>
    <span v-else-if="nivel(i) === 'media'" class="est-media">
      <span class="t-tenue">★</span>
      <span class="est-mitad">★</span>
    </span>
    <span v-else class="t-tenue">★</span>
  </template>
</template>

<style scoped>
.est-media{position:relative;display:inline-block}
.est-mitad{position:absolute;left:0;top:0;width:50%;overflow:hidden}
</style>
