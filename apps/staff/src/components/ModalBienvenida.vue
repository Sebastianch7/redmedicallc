<script setup lang="ts">
/** Igual al modal `welcome-modal` de index.html:2577-2589. */
import { computed } from 'vue'
import { Modal } from '@redmedica/ui-kit'
import { useBienvenida } from '../core/useBienvenida'

const { abierto, resumen, nombre, fecha, saludo, cerrar } = useBienvenida()

const tarjetas = computed(() =>
  resumen.value
    ? [
        { n: resumen.value.citasHoy, l: 'Citas hoy', c: '--primary' },
        { n: resumen.value.urgenciasActivas, l: 'Urgencias activas', c: '--danger' },
        { n: resumen.value.hospitalizados, l: 'Hospitalizados', c: '--ink-soft' },
        { n: resumen.value.sinConfirmar, l: 'Sin confirmar', c: '--c-amber' },
      ]
    : []
)
</script>

<template>
  <Modal :open="abierto" size="lg" @update:open="cerrar">
    <div class="welcome-hero">
      <div class="welcome-greet">{{ saludo() }},<br /><b>{{ nombre }}</b></div>
      <div class="welcome-date">{{ fecha }}</div>
    </div>
    <div class="welcome-resumen-label">Tu resumen de hoy</div>
    <div class="welcome-grid">
      <div v-for="t in tarjetas" :key="t.l" class="welcome-card">
        <div class="wc-num" :style="{ color: `var(${t.c})` }">{{ t.n }}</div>
        <div class="wc-lab">{{ t.l }}</div>
      </div>
    </div>
    <button class="btn btn-primary bienv-entrar" @click="cerrar">Entrar a RedMédica →</button>
  </Modal>
</template>

<style scoped>
.welcome-hero {
  margin: -20px -22px 20px;
  padding: 22px 24px;
  border-bottom: 1px solid var(--border);
}
.welcome-greet {
  font-family: var(--font-display);
  font-size: 26px;
  line-height: 1.2;
  font-weight: 700;
}
.welcome-date {
  font-size: 14px;
  opacity: 0.85;
  margin-top: 8px;
  text-transform: capitalize;
}
.welcome-resumen-label {
  font-size: 13.5px;
  color: var(--ink-soft);
  margin-bottom: 12px;
  font-weight: 600;
}
.welcome-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}
@media (max-width: 540px) {
  .welcome-grid {
    grid-template-columns: 1fr 1fr;
  }
}
.welcome-card {
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 15px 10px;
  text-align: center;
}
.wc-num {
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 700;
  line-height: 1;
}
.wc-lab {
  font-size: 11.5px;
  color: var(--ink-soft);
  margin-top: 5px;
  font-weight: 600;
}
.bienv-entrar{width:100%;margin-top:18px}
</style>
