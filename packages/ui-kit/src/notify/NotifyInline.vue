<script setup lang="ts">
/** Reemplaza `aviso(contenedor, tipo, msg)` (portal.html) y `.note-*` (index.html). */
import type { NotifyType } from './types'

withDefaults(defineProps<{ type?: NotifyType; message?: string }>(), { type: 'info' })
</script>

<template>
  <div class="rm-notify" :class="`rm-notify--${type}`">
    <slot>{{ message }}</slot>
  </div>
</template>

<style scoped>
/* Mismos colores que .note-* (index.html:156-162) y .aviso.* (portal.html) */
.rm-notify {
  padding: 11px 13px;
  border-radius: var(--radius-sm);
  font-size: 12.5px;
  line-height: 1.5;
}
.rm-notify--info {
  background: var(--primary-tint);
  color: var(--primary-dark);
}
.rm-notify--err {
  background: var(--danger-tint);
  color: #a5322f;
}
.rm-notify--ok {
  background: #e4f2e8;
  color: #1a6b46;
}
.rm-notify--warn {
  background: #f9f0da;
  color: #8a5f0b;
  border-left: 3px solid var(--atencion);
}
</style>
