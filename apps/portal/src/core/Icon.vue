<script setup lang="ts">
/** Igual a `ico(n, px)` de portal.html:647-648. */
withDefaults(defineProps<{ name: string; size?: number; className?: string }>(), { size: 20 })
</script>

<template>
  <svg class="ic" :class="className" :width="size" :height="size" viewBox="0 0 24 24" aria-hidden="true">
    <use :href="`#i-${name}`" />
  </svg>
</template>
