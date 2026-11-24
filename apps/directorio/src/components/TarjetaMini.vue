<script setup lang="ts">
/**
 * Igual a la tarjeta ".mini" de medicos.html — usada en "Mejor puntuados"
 * (pintarFila con conPuntaje=true, medicos.html:435), "Se sumaron hace poco"
 * (conPuntaje=false, medicos.html:436) y "Espacio destacado" (con bio/precio,
 * medicos.html:450-459).
 */
import type { MedicoResumen } from '../types'
import Avatar from './Avatar.vue'
import EstrellasDe from './EstrellasDe.vue'

withDefaults(
  defineProps<{
    medico: MedicoResumen
    conPuntaje?: boolean
    conBio?: boolean
    conPrecio?: boolean
  }>(),
  { conPuntaje: true, conBio: false, conPrecio: false }
)

const emit = defineEmits<{ abrir: [id: string] }>()
</script>

<template>
  <div class="mini" @click="emit('abrir', medico.id)">
    <Avatar :nombre="medico.nombre" :foto="medico.foto" />
    <div class="nom">{{ medico.nombre }}</div>
    <div class="esp">{{ medico.especialidad || '' }}</div>
    <div class="don">{{ medico.clinica || medico.ciudad || '' }}</div>
    <div v-if="conPuntaje && medico.puntaje" class="est">
      <EstrellasDe :puntaje="medico.puntaje" /> <small>({{ medico.opiniones }})</small>
    </div>
    <div v-if="conBio && medico.bio" class="bio">{{ medico.bio }}</div>
    <div v-if="conPrecio && medico.precio" class="pre tm-pre">
      {{ medico.moneda }} {{ medico.precio }}
    </div>
  </div>
</template>

<style scoped>
.tm-pre{font-size:14px}
</style>
