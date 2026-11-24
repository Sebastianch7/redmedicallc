<script setup lang="ts">
/** Igual al bloque `dest-caja` de `cargarDestacadosApp()`, portal.html:2185-2205. */
import { iniciales } from '../../../core/iniciales'
import { usePerfilMedico } from '../../../core/perfilMedico'
import EstrellasDe from '../../../components/EstrellasDe.vue'
import type { MedicoDestacadoRed } from '../composables/useDestacadosRed'
import { usePrevision } from '../../../core/prevision'

defineProps<{ destacados: MedicoDestacadoRed[] }>()
/** El precio con la previsión del paciente, igual que en las tarjetas de abajo. */
const { textoTarifa } = usePrevision()

const { abrir } = usePerfilMedico()
</script>

<template>
  <div v-if="destacados.length" class="dest-caja">
    <div class="dest-cab">
      <span class="dest-tag">DESTACADO</span>
      <span>Perfiles con membresía · cumplen el mismo piso de calidad</span>
    </div>
    <button v-for="m in destacados" :key="m.id" class="dest-fila" @click="abrir(m.id)">
      <span class="av-med bdr-av">
        <img v-if="m.foto" :src="m.foto" alt="" />
        <template v-else>{{ iniciales(m.nombre) }}</template>
      </span>
      <span class="bdr-info">
        <b class="bdr-nombre">{{ m.nombre }}</b>
        <span class="bdr-esp">{{ m.especialidad || '' }}</span>
        <span class="bloque fs-75 t-tenue">{{ m.clinica || m.ciudad || '' }}</span>
      </span>
      <span class="bdr-der">
        <span v-if="m.puntaje" class="bloque t-oro fs-80"><EstrellasDe :puntaje="m.puntaje" /></span>
        <b v-if="textoTarifa(m.id)?.monto" class="fs-85" :title="textoTarifa(m.id)?.etiqueta">{{ textoTarifa(m.id)?.monto }}</b>
        <b v-else-if="m.precio" class="fs-85">{{ m.moneda }} {{ m.precio }}</b>
      </span>
    </button>
  </div>
</template>

<style scoped>
.bdr-av{width:44px;height:44px;flex:0 0 44px;font-size:.85rem}
.bdr-info{flex:1;min-width:0;text-align:left}
.bdr-nombre{display:block;font-size:.92rem}
.bdr-esp{display:block;font-size:.79rem;color:var(--verde-2);font-weight:600}
.bdr-der{flex:none;text-align:right}
</style>
