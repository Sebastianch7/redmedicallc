<script setup lang="ts">
/** Igual a `vistaResultados()` de portal.html:1740-1758. */
import Icon from '../../../core/Icon.vue'
import { useEstadoPortal } from '../../../core/estado'
import { useDescarga } from '../../../core/useDescarga'
import BloqueResultados from '../components/BloqueResultados.vue'

const { datos } = useEstadoPortal()
const { abrir: elegirDescarga } = useDescarga()
</script>

<template>
  <!-- Desde 1024px, laboratorio e imágenes lado a lado. -->
  <div class="dos-col">
    <div class="col"><BloqueResultados titulo="Laboratorio" icono="lab" :items="datos!.laboratorio" /></div>
    <div class="col"><BloqueResultados titulo="Imágenes" icono="imagen" :items="datos!.imagenes" /></div>
  </div>
  <button class="btn btn-sec btn-full no-imp mt-90" @click="elegirDescarga('resultado')">
    <Icon name="bajar" :size="18" className="sm" /> Elegir exámenes para descargar
  </button>
  <p class="resultados-nota">
    Podés elegir de qué clínica y de qué especialidad, sin entregar todo tu historial.
  </p>
</template>

<style scoped>
.resultados-nota{font-size:.8rem;color:var(--gris);text-align:center;margin-top:.5rem}
</style>
