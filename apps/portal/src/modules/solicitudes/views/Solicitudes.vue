<script setup lang="ts">
/**
 * "Mis solicitudes": lo que el paciente le pidió a la clínica (control, seguimiento, historial…), en qué está y
 * qué sigue. Se llega desde el aviso de Inicio y desde Mi cuenta.
 */
import { onMounted, ref } from 'vue'
import { fecha } from '@redmedica/date-utils'
import Icon from '../../../core/Icon.vue'
import { ir } from '../../../core/estado'
import { useMisSolicitudes } from '../composables/useMisSolicitudes'
import { estadoSolicitud, nombreTipo, queSigue } from '../solicitudes'

const { cargando, error, abiertas, cerradas, cargar } = useMisSolicitudes()
const verCerradas = ref(false)

onMounted(cargar)
</script>

<template>
  <button class="btn btn-fant btn-sm mb-85" @click="ir('inicio')">‹ Volver</button>

  <div v-if="cargando" class="cargando">Cargando tus solicitudes…</div>
  <div v-else-if="error" class="aviso err">{{ error }}</div>
  <template v-else>
    <div class="sec-tit">Esperando respuesta</div>
    <div class="card">
      <div v-if="!abiertas.length" class="vacio">
        <span class="ic"><Icon name="tilde" :size="30" /></span>No tenés nada esperando respuesta de la clínica.
      </div>
      <div v-for="s in abiertas" :key="s.id" class="item solicitud">
        <div class="cab">
          <strong>{{ nombreTipo(s.tipo) }}</strong>
          <span class="et2" :class="estadoSolicitud(s.estado).clase">{{ estadoSolicitud(s.estado).texto }}</span>
        </div>
        <p v-if="s.medico" class="sol-medico">Con {{ s.medico }}{{ s.especialidad ? ' · ' + s.especialidad : '' }}</p>
        <p v-if="s.detalle" class="sol-detalle">“{{ s.detalle }}”</p>
        <p class="sol-sigue"><Icon name="tiempo" :size="15" /> {{ queSigue(s) }}</p>
        <div class="sol-fecha">Pedida el {{ fecha(s.cuando, true) }}</div>
      </div>
    </div>

    <template v-if="cerradas.length">
      <button class="btn btn-fant btn-full mt-40" :aria-expanded="verCerradas" @click="verCerradas = !verCerradas">
        {{ verCerradas ? 'Ocultar' : 'Ver' }} las anteriores ({{ cerradas.length }})
      </button>
      <div v-if="verCerradas" class="card mt-60">
        <div v-for="s in cerradas" :key="s.id" class="item solicitud">
          <div class="cab">
            <strong>{{ nombreTipo(s.tipo) }}</strong>
            <span class="et2" :class="estadoSolicitud(s.estado).clase">{{ estadoSolicitud(s.estado).texto }}</span>
          </div>
          <p v-if="s.medico" class="sol-medico">Con {{ s.medico }}</p>
          <p v-if="s.detalle" class="sol-detalle">{{ s.detalle }}</p>
          <div class="sol-fecha">{{ fecha(s.cuando, true) }}</div>
        </div>
      </div>
    </template>
  </template>
</template>

<style scoped>
.solicitud .cab {
  flex-wrap: nowrap;
}
.solicitud .cab strong {
  flex: 1;
  min-width: 0;
}
.solicitud .cab .et2 {
  flex: none;
  white-space: nowrap;
}
.sol-medico {
  color: var(--gris);
}
.sol-detalle {
  font-style: italic;
}
.sol-sigue {
  display: flex;
  gap: 0.35rem;
  align-items: flex-start;
  color: var(--texto) !important;
}
.sol-fecha {
  font-size: 0.75rem;
  color: var(--gris-2);
  margin-top: 0.35rem;
}
</style>
