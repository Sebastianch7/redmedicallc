<script setup lang="ts">
import { watch } from 'vue'
/** Igual al bloque #resultados de medicos.html:230-236,551-608. */
import { useBusqueda } from '../composables/useBusqueda'
import { usePerfilOverlay } from '../composables/usePerfilOverlay'
import TarjetaResultado from '../components/TarjetaResultado.vue'
import { usePrevision } from '../composables/usePrevision'

const { titulo, items, total, buscando, errorBusqueda, buscar, volverAPortada } = useBusqueda()
/** Precio de cada resultado con la previsión elegida. */
const { mia, cargarTarifas } = usePrevision()
watch(
  () => [items.value.map((m) => m.id).join(','), mia.value],
  () => void cargarTarifas(items.value.map((m) => m.id)),
  { immediate: true }
)
const { abrir } = usePerfilOverlay()
</script>

<template>
  <div class="in">
    <div class="sec-cab">
      <h2>{{ titulo }}</h2>
      <span class="mas" @click="volverAPortada">Volver a la portada ›</span>
    </div>

    <div>
      <div v-if="buscando && !items.length" class="cargando">Buscando…</div>

      <div v-else-if="errorBusqueda" class="vacio">
        No pudimos cargar el directorio. Probá de nuevo en un momento.
      </div>

      <div v-else-if="!items.length" class="vacio">
        No encontramos profesionales con esa búsqueda.<br />
        Probá con otra especialidad o sacá algún filtro.
        <div class="res-volver">
          <button class="btn btn-linea" @click="volverAPortada">Ver todas las especialidades</button>
        </div>
      </div>

      <template v-else>
        <TarjetaResultado v-for="m in items" :key="m.id" :medico="m" @abrir="abrir" />
        <div v-if="items.length < total" class="res-mas">
          <button class="btn btn-linea" :disabled="buscando" @click="buscar(true)">
            Ver más profesionales ({{ total - items.length }} restantes)
          </button>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.res-volver{margin-top:14px}
.res-mas{text-align:center;margin-top:16px;margin-bottom:24px}
</style>
