<script setup lang="ts">
/** "Cirugías" — igual al `pane-cirugias` de `openAdmFicha()` (index.html:8358-8361), T4.hosp.4. */
import { useFichaAdmision } from '../composables/useFichaAdmision'
import { useCirugias } from '../composables/useCirugias'
import PanelCirugias from './PanelCirugias.vue'
import ModalCirugia from './ModalCirugia.vue'

const { enc } = useFichaAdmision()
const { abrirNueva } = useCirugias()
</script>

<template>
  <div v-if="enc" class="er-pane">
    <div class="panel">
      <div class="panel-h">Cirugías del paciente <button class="ph-btn" @click="abrirNueva">+ Programar cirugía</button></div>
      <div class="panel-c"><PanelCirugias :enc="enc" /></div>
    </div>
    <ModalCirugia :enc="enc" />
  </div>
</template>
