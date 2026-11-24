<script setup lang="ts">
/** Igual a `startVideoCall()`/`endVideoCall()` de index.html:3390-3446. */
import { onUnmounted, ref, watch } from 'vue'
import { Icon } from '@redmedica/ui-kit'
import { useVideollamada } from '../core/useVideollamada'

const { abierta, estado, salir, setContenedor } = useVideollamada()
const cajaRef = ref<HTMLElement | null>(null)

watch(cajaRef, (el) => setContenedor(el))
onUnmounted(() => setContenedor(null))
</script>

<template>
  <div v-if="abierta" class="video-overlay">
    <div class="video-bar">
      <span><Icon name="video" :size="16" /> Videollamada · RedMédica</span>
      <button class="btn btn-danger vll-fin" @click="salir">✕ Finalizar</button>
    </div>
    <div ref="cajaRef" class="vll-caja">
      {{ estado }}
    </div>
  </div>
</template>

<style scoped>
/* (0,2,0) le gana a `.btn` (0,1,0) en padding. */
.vll-fin{padding:6px 14px}
.vll-caja{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;color:#fff;text-align:center;padding:20px}
</style>
