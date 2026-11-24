<script setup lang="ts">
/** Igual a `_admBar(label, n, total, cls)` de index.html:10399. */
import { computed } from 'vue'
const props = defineProps<{ label: string; n: number; total: number; color?: string }>()
const pct = computed(() => (props.total ? Math.min(100, Math.round((100 * props.n) / props.total)) : 0))
</script>

<template>
  <div class="u-mb-10">
    <div class="bp-cab">
      <span>{{ label }}</span><b>{{ n }} · {{ pct }}%</b>
    </div>
    <div class="bp-track">
      <div :style="{ height: '100%', width: pct + '%', background: color || 'var(--primary)' }"></div>
    </div>
  </div>
</template>

<style scoped>
.bp-cab{display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px}
.bp-track{height:16px;background:var(--surface-2);border-radius:5px;overflow:hidden}
</style>
