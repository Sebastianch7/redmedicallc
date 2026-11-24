<script setup lang="ts">
/** Igual a portal.html:587-602. */
import { ref } from 'vue'
import { useArranque } from '../core/useArranque'

const { mensajeVincular, reclamar, salir } = useArranque()

const vDoc = ref('')
const vNac = ref('')

function onReclamar(): void {
  reclamar(vDoc.value, vNac.value)
}
</script>

<template>
  <div id="vincular" class="vincular-fondo">
    <div class="acc">
      <div class="marca">
        <div class="logo">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </div>
        <h1>Encontrá tu ficha</h1>
        <p>Buscamos tu historia en las clínicas de la red</p>
      </div>

      <div v-if="mensajeVincular" class="aviso" :class="mensajeVincular.tipo">{{ mensajeVincular.texto }}</div>

      <form @submit.prevent="onReclamar">
        <div class="campo">
          <label>Documento de identidad</label>
          <input v-model="vDoc" type="text" required inputmode="numeric" placeholder="Ej: 12345678" />
        </div>
        <div class="campo">
          <label>Fecha de nacimiento</label>
          <input v-model="vNac" type="date" required />
          <small class="vincular-nota">La usamos para confirmar que sos vos.</small>
        </div>
        <button class="btn btn-full" type="submit">Buscar mi ficha</button>
      </form>
      <button class="btn btn-fant btn-full mt-70" @click="salir">Cerrar sesión</button>
    </div>
  </div>
</template>

<style scoped>
.vincular-fondo{min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:1.25rem}
.vincular-nota{color:var(--gris-2);font-size:.76rem}
</style>
