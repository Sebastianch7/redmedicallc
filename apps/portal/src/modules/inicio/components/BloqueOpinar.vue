<script setup lang="ts">
/**
 * Opinar sobre una consulta ya atendida — de a una: pedirle cinco opiniones
 * juntas es pedirle ninguna. Igual a `bloqueOpinar()` de portal.html:993-1014.
 */
import { computed } from 'vue'
import { fecha } from '@redmedica/date-utils'
import { useEstadoPortal } from '../../../core/estado'
import { useInicio } from '../composables/useInicio'

const { paraOpinar } = useEstadoPortal()
const { puntaje, opTexto, opMensaje, opEnviando, nombreAMedias, elegirEstrellas, enviarOpinion, saltarOpinion } = useInicio()

const cita = computed(() => paraOpinar.value[0])
</script>

<template>
  <div v-if="cita" class="decidir">
    <h4>¿Cómo te fue con {{ cita.medico || 'tu médico' }}?</h4>
    <p>
      {{ cita.especialidad || '' }}{{ cita.clinica ? ' · ' + cita.clinica : '' }}{{ cita.cuando ? ' · ' + fecha(cita.cuando) : '' }}.
      Se publica en su perfil apenas la enviás, con tu nombre a medias: <b>{{ nombreAMedias() }}</b>.
    </p>
    <div class="opinar-estrellas">
      <button
        v-for="n in 5"
        :key="n"
        type="button"
        class="estrella"
        :class="{ on: n <= puntaje }"
        :aria-label="`${n} estrella${n > 1 ? 's' : ''}`"
        @click="elegirEstrellas(n)"
      >
        {{ n <= puntaje ? '★' : '☆' }}
      </button>
    </div>
    <textarea
      v-model="opTexto"
      rows="3"
      placeholder="Contá cómo fue la atención (opcional)"
      maxlength="600"
      class="mb-60"
    ></textarea>
    <div v-if="opMensaje" class="aviso" :class="opMensaje.tipo">{{ opMensaje.texto }}</div>
    <div class="par">
      <button class="btn" :disabled="opEnviando" @click="enviarOpinion(cita.cita_id)">Enviar</button>
      <button class="btn btn-sec" :disabled="opEnviando" @click="saltarOpinion">Ahora no</button>
    </div>
  </div>
</template>

<style scoped>
.opinar-estrellas{display:flex;gap:.4rem;justify-content:center;margin-bottom:.7rem}
</style>
