<script setup lang="ts">
/** "Nuevo artículo"/"Editar artículo" — igual a `_invOpenModal()`/`saveInv()` de index.html:10410-10437. */
import { Modal, useNotify } from '@redmedica/ui-kit'
import { useInventario } from '../composables/useInventario'

const { modalAbierto, editandoId, form, cerrar, guardar } = useInventario()
const { toast } = useNotify()

async function onGuardar(): Promise<void> {
  const r = await guardar()
  if (!r.ok) {
    toast(r.error || 'Error', 'err')
    return
  }
  toast('Guardado', 'ok')
}
</script>

<template>
  <Modal :open="modalAbierto" :title="editandoId ? 'Editar artículo' : 'Nuevo artículo'" @update:open="cerrar">
    <div class="field"><label>Nombre *</label><input v-model="form.name" placeholder="Ej: Guantes de nitrilo" /></div>
    <div class="row-2">
      <div class="field"><label>Categoría</label><input v-model="form.category" placeholder="Insumos, Medicamentos…" /></div>
      <div class="field"><label>Unidad</label><input v-model="form.unit" placeholder="cajas, unidades…" /></div>
    </div>
    <div class="row-2">
      <div class="field"><label>Cantidad actual</label><input v-model="form.quantity" type="number" /></div>
      <div class="field"><label>Stock mínimo (alerta)</label><input v-model="form.minQuantity" type="number" /></div>
    </div>
    <div class="field"><label>Notas</label><input v-model="form.notes" /></div>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrar">Cancelar</button>
      <button class="btn btn-primary" @click="onGuardar">Guardar</button>
    </template>
  </Modal>
</template>
