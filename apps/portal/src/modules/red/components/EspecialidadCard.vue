<script setup lang="ts">
/** Igual a una tarjeta de `pintarEspecialidades()`, portal.html:2106-2124. */
import { EspecialidadIcon } from '@redmedica/ui-kit'
import type { EspecialidadRed } from '../composables/useRed'

defineProps<{ especialidad: EspecialidadRed }>()
defineEmits<{ elegir: [nombre: string] }>()
</script>

<template>
  <button type="button" class="esp-card" @click="$emit('elegir', especialidad.nombre)">
    <span class="esp-flecha" aria-hidden="true">→</span>
    <span class="esp-ic"><EspecialidadIcon :nombre="especialidad.nombre" :size="24" /></span>
    <span class="esp-nom">{{ especialidad.nombre }}</span>
    <span class="esp-n">{{ especialidad.cuantos }} {{ especialidad.cuantos === 1 ? 'médico' : 'médicos' }}</span>
  </button>
</template>
