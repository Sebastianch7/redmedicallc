<script setup lang="ts">
/** Igual a foto()/iniciales() en medicos.html:398-399,419. */
defineProps<{ nombre?: string | null; foto?: string | null }>()

function iniciales(n?: string | null): string {
  return (
    String(n || '')
      .replace(/^(Dr|Dra|Lic|Ps)\.?\s*/i, '')
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0] || '')
      .join('')
      .toUpperCase() || 'MD'
  )
}
</script>

<template>
  <div class="av">
    <img v-if="foto" :src="foto" alt="" loading="lazy" />
    <template v-else>{{ iniciales(nombre) }}</template>
  </div>
</template>
