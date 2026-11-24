<script setup lang="ts">
/**
 * Tarjeta con barras horizontales o verticales — igual a `card(t, hbars(rows))`/
 * `card(t, vbars(rows))` de `loadAdmin()` (index.html), con las mismas clases
 * que `PanelInicio.vue` (`hbar-row`/`hbar-track`/`vbars`).
 */
import { computed } from 'vue'
import type { BarRow } from '../types'

const props = withDefaults(defineProps<{ titulo: string; filas: BarRow[]; vertical?: boolean }>(), { vertical: false })
const max = computed(() => Math.max(1, ...props.filas.map((r) => r.value)))
const pct = (v: number) => Math.round((v / max.value) * 100)
</script>

<template>
  <div class="card">
    <div class="card-h">{{ titulo }}</div>
    <div class="card-c">
      <div v-if="!filas.length" class="doc-empty">Sin datos en el periodo.</div>
      <template v-else-if="vertical">
        <div class="vbars">
          <div v-for="(r, i) in filas" :key="i" class="vbar" :title="`${r.label}: ${r.value}`" :style="{ height: pct(r.value) + '%' }"></div>
        </div>
        <div class="vbars-x"><span>{{ filas[0]?.label }}</span><span>{{ filas.at(-1)?.label }}</span></div>
      </template>
      <template v-else>
        <div v-for="r in filas" :key="r.label" class="hbar-row">
          <div class="tb-etq">{{ r.label }}</div>
          <div class="hbar-track"><div class="hbar-fill" :style="{ width: pct(r.value) + '%', background: r.color || 'var(--primary)' }"></div></div>
          <div class="hbar-val">{{ r.value }}</div>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.tb-etq{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
</style>
