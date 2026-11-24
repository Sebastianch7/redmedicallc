<script setup lang="ts">
/**
 * "Pegar precios desde Excel" — igual a `preciosImportar()`/
 * `preciosPrevisualizar()`/`preciosGuardarLote()` de index.html:9530-9610.
 */
import { computed, ref } from 'vue'
import { Modal, useNotify } from '@redmedica/ui-kit'
import { PRECIO_CATS } from '../constants'
import { usePrecios } from '../composables/usePrecios'

const { modalImportarAbierto, textoImportar, monedaImportar, previsualizacion, cerrarImportar, previsualizar, guardarLote } = usePrecios()
const { toast } = useNotify()
const guardando = ref(false)

const hayFilasListas = computed(() => (previsualizacion.value?.filas.length ?? 0) > 0)

async function onGuardar(): Promise<void> {
  guardando.value = true
  try {
    const r = await guardarLote()
    if (!r.ok) {
      toast(r.error || 'No se pudo guardar', 'err')
      return
    }
    toast(`${r.cantidad} precios cargados`, 'ok')
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <Modal :open="modalImportarAbierto" title="Pegar precios desde Excel" size="xl" @update:open="cerrarImportar">
    <div class="note note-info u-mb-12">
      En Excel, poné una fila por ítem con estas columnas <b>en este orden</b>:<br />
      <b>Nombre · Precio · Categoría · Código</b><br />
      Seleccioná el rango (sin los títulos), copiá con Ctrl+C, y pegá acá abajo.<br />
      La categoría y el código son opcionales. Si no ponés categoría, queda como "Otro".
    </div>
    <div class="field">
      <label>Pegá acá</label>
      <textarea v-model="textoImportar" rows="10" placeholder="Hematología completa&#9;12&#9;laboratorio&#9;LAB-HEM" class="imp-texto"></textarea>
    </div>
    <div class="field"><label>Moneda para todos</label><input v-model="monedaImportar" class="imp-moneda" /></div>

    <div v-if="previsualizacion">
      <div v-if="previsualizacion.errores.length" class="note note-err u-mt-12">
        <b>{{ previsualizacion.errores.length }} fila(s) con problema:</b><br />
        <template v-for="(e, i) in previsualizacion.errores.slice(0, 8)" :key="i">{{ e }}<br /></template>
        <template v-if="previsualizacion.errores.length > 8">…</template>
      </div>
      <template v-if="previsualizacion.filas.length">
        <div class="note note-info imp-listos"><b>{{ previsualizacion.filas.length }} precio(s) listos para guardar.</b></div>
        <div class="imp-previa">
          <table class="audit-table">
            <thead>
              <tr>
                <th>Ítem</th>
                <th>Precio</th>
                <th>Categoría</th>
                <th>Código</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(f, i) in previsualizacion.filas" :key="i">
                <td>{{ f.name }}</td>
                <td>{{ f.price.toFixed(2) }}</td>
                <td>{{ PRECIO_CATS[f.category] }}</td>
                <td>{{ f.code || '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
      <div v-else class="note note-err u-mt-12">No hay ninguna fila válida para guardar.</div>
    </div>

    <template #footer>
      <button class="btn" @click="previsualizar">Revisar antes de guardar</button>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrarImportar">Cancelar</button>
      <button v-if="hayFilasListas" class="btn btn-primary" :disabled="guardando" @click="onGuardar">{{ guardando ? 'Guardando…' : 'Guardar' }}</button>
    </template>
  </Modal>
</template>

<style scoped>
.imp-texto{font-family:monospace;font-size:12.5px}
.imp-moneda{max-width:120px}
.imp-listos{margin-top:12px;background:#e3f5ea;border-color:#a8d9bd;color:#0b6b3a}
.imp-previa{max-height:220px;overflow:auto;margin-top:8px}
</style>
