<script setup lang="ts">
/** Igual a `entrarVideo()` de portal.html:2894-2947 (ver `core/videollamada.ts` para el fix de la condición de carrera, T3.tele.4). */
import { onUnmounted, ref, watch } from 'vue'
import Icon from '../core/Icon.vue'
import { useVideollamada } from '../core/videollamada'

const { abierta, estado, salir, setContenedor } = useVideollamada()
const cajaRef = ref<HTMLElement | null>(null)

watch(cajaRef, (el) => setContenedor(el))
onUnmounted(() => setContenedor(null))
</script>

<template>
  <div v-if="abierta" class="vl-fondo">
    <div class="vl-barra">
      <span><Icon name="video" :size="18" className="sm" /> Videollamada</span>
      <button
        class="vl-salir"
        @click="salir"
      >
        <Icon name="salir" :size="18" className="sm" /> Salir
      </button>
    </div>
    <div ref="cajaRef" class="vl-caja">
      {{ estado }}
    </div>
  </div>
</template>

<style scoped>
.vl-fondo{position:fixed;inset:0;background:#0d1117;z-index:99;display:flex;flex-direction:column}
.vl-barra{display:flex;align-items:center;gap:.7rem;padding:.6rem .9rem;background:#161b22;color:#fff;font-size:.9rem}
.vl-salir{margin-left:auto;background:#c0392b;color:#fff;border:0;border-radius:6px;padding:.4rem .9rem;font:inherit;cursor:pointer}
.vl-caja{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;color:#fff;text-align:center;padding:1.2rem}
</style>
