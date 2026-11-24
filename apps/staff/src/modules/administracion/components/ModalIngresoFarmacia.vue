<script setup lang="ts">
/** "Recibir mercadería" — igual a `farmaIngreso()` de index.html:10322-10355. */
import { ref } from 'vue'
import { Modal, useNotify } from '@redmedica/ui-kit'
import { useFarmacia } from '../composables/useFarmacia'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { modalIngresoAbierto, articuloActivo, formIngreso, cerrarIngreso, confirmarIngreso } = useFarmacia()
const { toast } = useNotify()
const error = ref('')
const enviando = ref(false)

async function onRegistrar(): Promise<void> {
  error.value = ''
  enviando.value = true
  try {
    const r = await confirmarIngreso()
    if (!r.ok) {
      error.value = r.error || 'No se pudo registrar.'
      return
    }
    toast('✓ Mercadería registrada', 'ok')
  } finally {
    enviando.value = false
  }
}

function onCerrar(): void {
  error.value = ''
  cerrarIngreso()
}
</script>

<template>
  <Modal :open="modalIngresoAbierto" title="Recibir mercadería" @update:open="onCerrar">
    <div class="note note-info u-mb-12"><b>{{ articuloActivo?.nombre }}</b></div>
    <div v-if="error" class="note note-err u-mb-10">{{ error }}</div>
    <div class="row-2">
      <div class="field"><label>Número de lote *</label><input v-model="formIngreso.lote" placeholder="Ej: L2026-045" /></div>
      <div class="field"><label>Vencimiento</label><input v-model="formIngreso.vencimiento" type="date" /></div>
    </div>
    <div class="row-2">
      <div class="field"><label>Cantidad recibida *</label><input v-model="formIngreso.cantidad" type="number" min="1" step="1" /></div>
      <div class="field"><label>Costo por unidad</label><input v-model="formIngreso.costo" type="number" step="0.01" placeholder="Opcional" /></div>
    </div>
    <div class="field"><label>Proveedor</label><input v-model="formIngreso.proveedor" placeholder="Opcional" /></div>
    <NotaAyuda>El sistema no deja ingresar un lote que ya esté vencido.</NotaAyuda>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="onCerrar">Cancelar</button>
      <button class="btn btn-primary" :disabled="enviando" @click="onRegistrar">Registrar ingreso</button>
    </template>
  </Modal>
</template>
