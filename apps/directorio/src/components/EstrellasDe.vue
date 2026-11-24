<script setup lang="ts">
/**
 * Igual a estrellasDe() en medicos.html:403-413 — un 4,5 se dibuja con media
 * estrella (grilla gris atrás + estrella recortada al 50% encima), nunca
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
    <span v-else-if="nivel(i) === 'media'" class="ed-media">
      <span class="ed-gris">★</span>
      <span class="ed-mitad">★</span>
    </span>
    <span v-else class="ed-gris">★</span>
  </template>
</template>

<style scoped>
.ed-media{position:relative;display:inline-block}
.ed-gris{color:var(--tenue)}
.ed-mitad{position:absolute;left:0;top:0;width:50%;overflow:hidden}
</style>
