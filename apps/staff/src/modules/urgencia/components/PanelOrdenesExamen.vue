<script setup lang="ts">
/**
 * "Órdenes de examen" — igual a la rama manual de `quickAddExam()`
 * (index.html:7572-7599), sin canasta ni catálogo de búsqueda (widgets
 * aparte, no migrados) y sin las interconsultas (pestaña Interconsultor).
 */
import { onMounted, watch } from 'vue'
import { Icon, useNotify } from '@redmedica/ui-kit'
import type { EncuentroDocumento } from '@redmedica/domain-encuentro'
import { useOrdenesExamen } from '../composables/useOrdenesExamen'
import { EXAM_CATS } from '../constants'
import { useDocumentos } from '../../documentos/composables/useDocumentos'

const props = defineProps<{ enc: EncuentroDocumento }>()
const { ordenes, cargando, form, cargar, agregar } = useOrdenesExamen()
const { toast } = useNotify()
const { imprimirOrden } = useDocumentos()

/** Una orden puede tener varios exámenes (un renglón por examen): el botón de imprimir va en el primero de cada orden. */
function esPrimeroDeSuOrden(i: number): boolean {
  return i === 0 || ordenes.value[i - 1].orderId !== ordenes.value[i].orderId
}

async function onImprimir(orderId: string): Promise<void> {
  if (!(await imprimirOrden(orderId))) toast('No se pudo cargar la orden', 'err')
}

onMounted(() => cargar(props.enc))
watch(
  () => props.enc.id,
  () => cargar(props.enc)
)

async function onAgregar(): Promise<void> {
  const r = await agregar(props.enc)
  if (!r.ok) {
    toast(r.error || 'No se pudo solicitar', 'err')
    return
  }
  toast('✓ Solicitado', 'ok')
  if (r.avisoCarga) toast(r.avisoCarga, 'err')
}
</script>

<template>
  <div>
    <div v-if="cargando" class="doc-empty">Cargando…</div>
    <div v-else-if="!ordenes.length" class="doc-empty">Sin órdenes de exámenes.</div>
    <div v-for="(o, i) in ordenes" v-else :key="o.orderId + o.name" class="med-row">
      <div class="mr-main">
        <div class="mr-title">{{ o.name }}</div>
        <div class="mr-sub">{{ EXAM_CATS[o.category] || o.category }}</div>
      </div>
      <button v-if="esPrimeroDeSuOrden(i)" class="btn btn-ghost poe-btn-icono" title="Imprimir orden completa" aria-label="Imprimir orden completa" @click="onImprimir(o.orderId)"><Icon name="imprimir" :size="16" /></button>
    </div>

    <div class="poe-form">
      <input v-model="form.name" placeholder="Ej: Hemograma, RX tórax" class="poe-nombre" />
      <select v-model="form.category" class="poe-categoria">
        <option v-for="(label, k) in EXAM_CATS" :key="k" :value="k">{{ label }}</option>
      </select>
      <button class="btn" @click="onAgregar">+ Solicitar</button>
    </div>
  </div>
</template>

<style scoped>
.poe-btn-icono{padding:3px 9px}
.poe-form{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.poe-nombre{flex:1.6;min-width:140px}
.poe-categoria{flex:1;min-width:130px}
</style>
