<script setup lang="ts">
/** "Entregar del stock" — igual a `farmaEntrega()` de index.html:10358-10391. */
import { ref } from 'vue'
import { Modal, useNotify } from '@redmedica/ui-kit'
import { useFarmacia } from '../composables/useFarmacia'

const { modalEntregaAbierto, articuloActivo, formEntrega, cerrarEntrega, confirmarEntrega } = useFarmacia()
const { toast } = useNotify()
const error = ref('')
const enviando = ref(false)

async function onEntregar(): Promise<void> {
  error.value = ''
  enviando.value = true
  try {
    const r = await confirmarEntrega()
    if (!r.ok) {
      error.value = r.error || 'No se pudo entregar.'
      return
    }
    toast(r.mensaje || 'Entregado', 'ok')
  } finally {
    enviando.value = false
  }
}

function onCerrar(): void {
  error.value = ''
  cerrarEntrega()
}
</script>

<template>
  <Modal :open="modalEntregaAbierto" title="Entregar del stock" @update:open="onCerrar">
    <div class="note note-info u-mb-12"><b>{{ articuloActivo?.nombre }}</b><br />Se descuenta del lote que vence primero.</div>
    <div v-if="error" class="note note-err u-mb-10">{{ error }}</div>
    <div class="field"><label>Cantidad a entregar *</label><input v-model="formEntrega.cantidad" type="number" min="1" step="1" /></div>
    <div class="field"><label>Cédula del paciente</label><input v-model="formEntrega.documento" placeholder="Opcional — permite rastrear el lote después" /></div>
    <div class="field"><label>Motivo</label><input v-model="formEntrega.motivo" placeholder="Ej: retiro en farmacia" /></div>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="onCerrar">Cancelar</button>
      <button class="btn btn-primary" :disabled="enviando" @click="onEntregar">Entregar</button>
    </template>
  </Modal>
</template>
