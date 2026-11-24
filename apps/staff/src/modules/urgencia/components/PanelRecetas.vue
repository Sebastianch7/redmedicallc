<script setup lang="ts">
/** Panel "Recetas" de "Dato médico" — igual al panel de index.html:6701, con el editor completo (`openRxEditor()`) detrás de "+ Nueva". */
import { onMounted, watch } from 'vue'
import type { EncuentroDocumento } from '@redmedica/domain-encuentro'
import { useRecetas } from '../composables/useRecetas'
import ModalRecetaEditor from './ModalRecetaEditor.vue'
import type { Receta } from '../types'
import { Icon, useNotify } from '@redmedica/ui-kit'
import { useDocumentos } from '../../documentos/composables/useDocumentos'

const props = defineProps<{ enc: EncuentroDocumento }>()
const { recetas, cargando, cargar, abrirNueva, abrirEditar } = useRecetas()
const { imprimirReceta } = useDocumentos()
const { toast } = useNotify()

async function onImprimir(id: string): Promise<void> {
  if (!(await imprimirReceta(id))) toast('No se pudo cargar la receta', 'err')
}

onMounted(() => cargar(props.enc))
watch(
  () => props.enc.id,
  () => cargar(props.enc)
)

function resumen(r: Receta): string {
  return r.items.map((it) => it.medication).join(', ')
}
</script>

<template>
  <div>
    <div v-if="cargando" class="doc-empty">Cargando…</div>
    <div v-else-if="!recetas.length" class="doc-empty">Sin recetas cargadas.</div>
    <div v-for="r in recetas" :key="r.id" class="med-row prc-fila" @click="abrirEditar(r)">
      <div class="mr-main">
        <div class="mr-title">{{ resumen(r) || '—' }}</div>
        <div v-if="r.notes" class="mr-sub">{{ r.notes }}</div>
      </div>
      <button class="btn btn-ghost prc-btn-icono" title="Imprimir receta" aria-label="Imprimir receta" @click.stop="onImprimir(r.id)"><Icon name="imprimir" :size="16" /></button>
    </div>
    <button class="btn u-mt-8" @click="abrirNueva">+ Nueva</button>

    <ModalRecetaEditor :enc="enc" />
  </div>
</template>

<style scoped>
.prc-fila{cursor:pointer}
.prc-btn-icono{padding:3px 9px}
</style>
