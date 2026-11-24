<script setup lang="ts">
/** "¿Cuál es tu previsión?": se elige antes de ver las horas, porque de eso depende el precio. Queda guardada en la cuenta. */
import { onMounted } from 'vue'
import { usePrevision } from '../core/prevision'

const { previsiones, mia, cargar, elegir } = usePrevision()

onMounted(cargar)
</script>

<template>
  <label class="sel-prevision">
    <span class="sel-prevision-tit">Tu previsión</span>
    <select :value="mia" @change="elegir(($event.target as HTMLSelectElement).value)">
      <option value="">Elegí tu previsión…</option>
      <option v-for="p in previsiones" :key="p.codigo" :value="p.codigo">{{ p.nombre }}</option>
    </select>
    <span class="sel-prevision-nota">{{ mia ? 'Los precios que ves son los que te corresponden.' : 'El precio de la consulta depende de tu previsión.' }}</span>
  </label>
</template>
