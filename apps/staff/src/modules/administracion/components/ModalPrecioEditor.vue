<script setup lang="ts">
/** "Nuevo precio"/"Editar precio" — igual a `precioEditar()`/`precioGuardar()` de index.html:9471-9521. */
import { Modal, useNotify } from '@redmedica/ui-kit'
import { PRECIO_CATS } from '../constants'
import { usePrecios } from '../composables/usePrecios'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { modalAbierto, editandoId, form, cerrar, guardar } = usePrecios()
const { toast } = useNotify()

async function onGuardar(): Promise<void> {
  const r = await guardar()
  if (!r.ok) {
    toast(r.error || 'No se pudo guardar', 'err')
    return
  }
  toast(editandoId.value ? 'Precio actualizado' : 'Precio agregado', 'ok')
}
</script>

<template>
  <Modal :open="modalAbierto" :title="editandoId ? 'Editar precio' : 'Nuevo precio'" @update:open="cerrar">
    <div class="field"><label>Nombre del ítem</label><input v-model="form.name" placeholder="Ej: Hematología completa" /></div>
    <div class="row-2">
      <div class="field">
        <label>Categoría</label>
        <select v-model="form.category">
          <option v-for="(v, k) in PRECIO_CATS" :key="k" :value="k">{{ v }}</option>
        </select>
      </div>
      <div class="field"><label>Código <span class="u-fw4 u-suave">(opcional)</span></label><input v-model="form.code" placeholder="Ej: LAB-HEM" /></div>
    </div>
    <div class="row-2">
      <div class="field"><label>Precio</label><input v-model="form.price" type="number" step="0.01" min="0" /></div>
      <div class="field"><label>Moneda</label><input v-model="form.currency" /></div>
    </div>
    <NotaAyuda class="u-fs-12">El nombre tiene que parecerse a como lo escribe el médico. El sistema busca por coincidencia: "Hematología completa" encuentra "Hematología completa (VHS)".</NotaAyuda>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrar">Cancelar</button>
      <button class="btn btn-primary" @click="onGuardar">Guardar</button>
    </template>
  </Modal>
</template>
