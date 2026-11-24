<script setup lang="ts">
/** Equivalente a `ico(name, px)` de index.html/portal.html — mismo markup. */
withDefaults(defineProps<{ name: string; size?: number }>(), { size: 18 })
</script>

<template>
  <svg class="ic" :width="size" :height="size" viewBox="0 0 24 24" aria-hidden="true">
    <use :href="`#i-${name}`" />
  </svg>
</template>
