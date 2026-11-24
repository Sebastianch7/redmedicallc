<script setup lang="ts">
import { computed } from 'vue'
/**
 * Igual a la tarjeta ".tarjeta" de resultados en medicos.html:587-602, más el
 * pie de "Card de médico" de 05-componentes-ui.md (próxima disponibilidad +
 * Ver perfil / Agendar cita). La tarjeta entera sigue abriendo el perfil, como
 * .mini/.opi en el resto de la app.
 */
import type { MedicoResumen } from '../types'
import { PORTAL_URL } from '@redmedica/supabase-client'
import { fmtHorario } from '../core/formato'
import Avatar from './Avatar.vue'
import Estrellas from './Estrellas.vue'
import { usePrevision } from '../composables/usePrevision'

const props = defineProps<{ medico: MedicoResumen }>()
const { textoTarifa } = usePrevision()
const tarifa = computed(() => textoTarifa(props.medico.id))
const emit = defineEmits<{ abrir: [id: string] }>()
</script>

<template>
  <div class="tarjeta" @click="emit('abrir', medico.id)">
    <Avatar :nombre="medico.nombre" :foto="medico.foto" />
    <div class="med">
      <div v-if="medico.destacado" class="dest">DESTACADO</div>
      <div class="nom">{{ medico.nombre }}</div>
      <div class="esp">{{ medico.especialidad || '' }}</div>
      <div class="don">{{ medico.clinica || '' }}{{ medico.ciudad ? ' · ' + medico.ciudad : '' }}</div>
      <div v-if="medico.bio" class="bio">{{ medico.bio }}{{ medico.bio.length >= 180 ? '…' : '' }}</div>
      <span v-if="medico.atiende_online" class="pin">Atiende por videollamada</span>
      <div v-if="medico.proxima_disponibilidad" class="disp">
        Próximo turno: <b>{{ fmtHorario(medico.proxima_disponibilidad) }}</b>
      </div>
      <div class="acciones">
        <button class="btn btn-linea" @click.stop="emit('abrir', medico.id)">Ver perfil</button>
        <!-- Mismo destino que "Entrar para agendar" del perfil; solo si hay turno, igual que ahí. -->
        <a v-if="medico.proxima_disponibilidad" class="btn" :href="PORTAL_URL" @click.stop>Agendar cita</a>
      </div>
    </div>
    <div class="lado">
      <Estrellas :puntaje="medico.puntaje" :cuantas="medico.opiniones" />
      <template v-if="tarifa?.monto">
        <div class="pre">{{ tarifa.monto }}</div>
        <div class="pre-prev" :class="{ conv: tarifa.convenio }">{{ tarifa.etiqueta }}</div>
      </template>
      <div v-else-if="medico.precio" class="pre">{{ medico.moneda }} {{ medico.precio }}</div>
    </div>
  </div>
</template>
