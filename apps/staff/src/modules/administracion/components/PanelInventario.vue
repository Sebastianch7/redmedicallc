<script setup lang="ts">
/** "Inventario" — igual al bloque `admp-inventario` de `loadInventory()` (index.html:10216-10238). */
import { computed, onMounted } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { can } from '../../../core/roleAccess'
import { useInventario } from '../composables/useInventario'
import ModalInventarioItem from './ModalInventarioItem.vue'
import type { InventoryItem } from '../types'

const { lista, cargando, abrirNuevo, abrirEditar, ajustar, eliminar, cargar } = useInventario()
const { toast } = useNotify()

const bajoMinimo = computed(() => lista.value.filter((i) => Number(i.quantity) <= Number(i.min_quantity)))

function esBajo(i: InventoryItem): boolean {
  return Number(i.quantity) <= Number(i.min_quantity)
}

async function onEliminar(id: string): Promise<void> {
  if (!confirm('¿Eliminar este artículo del inventario?')) return
  await eliminar(id)
  toast('Eliminado', 'ok')
}

onMounted(cargar)
</script>

<template>
  <div v-if="cargando" class="doc-empty">Cargando…</div>
  <template v-else>
    <div class="inv-barra">
      <div class="u-flex-1"></div>
      <button class="btn btn-primary" @click="abrirNuevo">+ Agregar artículo</button>
    </div>
    <div v-if="bajoMinimo.length" class="note note-err u-mb-12"><b>⚠ Stock bajo ({{ bajoMinimo.length }}):</b> {{ bajoMinimo.map((i) => i.name).join(', ') }}</div>
    <div class="card">
      <div class="card-c u-p-0">
        <table class="audit-table">
          <thead>
            <tr>
              <th>Artículo</th>
              <th>Categoría</th>
              <th>Cantidad</th>
              <th>Mínimo</th>
              <th>Ajustar</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!lista.length">
              <td colspan="6" class="inv-vacio">Sin artículos. Agregá el primero.</td>
            </tr>
            <tr v-for="i in lista" :key="i.id">
              <td><b>{{ i.name }}</b> <span v-if="esBajo(i)" class="role-badge inv-bajo">bajo</span></td>
              <td>{{ i.category || '—' }}</td>
              <td :style="{ fontWeight: 700, color: esBajo(i) ? '#a01c1c' : 'var(--primary-dark)' }">{{ i.quantity }}{{ i.unit ? ' ' + i.unit : '' }}</td>
              <td>{{ i.min_quantity }}</td>
              <td>
                <button class="btn btn-ghost inv-btn-ajuste" @click="ajustar(i.id, -1)">−</button>
                <button class="btn btn-ghost inv-btn-ajuste" @click="ajustar(i.id, 1)">+</button>
              </td>
              <td>
                <button class="btn btn-ghost inv-btn-editar" @click="abrirEditar(i.id)">Editar</button>
                <button v-if="can('eliminar')" class="btn btn-danger inv-btn-x" @click="onEliminar(i.id)">×</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </template>

  <ModalInventarioItem />
</template>

<style scoped>
.inv-barra{display:flex;align-items:center;gap:10px;margin-bottom:12px}
/* padding sin !important a propósito: `.audit-table td` lo fija con !important y ya le ganaba al style en línea */
.inv-vacio{text-align:center;color:var(--ink-soft);padding:24px}
.inv-bajo{background:#fdeaea;color:#a01c1c}
.inv-btn-ajuste{padding:2px 9px}
.inv-btn-editar{padding:3px 9px}
.inv-btn-x{padding:3px 8px}
</style>
