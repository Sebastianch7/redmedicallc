import { reactive, ref } from 'vue'
import { ajustarInventario, cargarInventario, eliminarInventario, guardarInventario } from '../api'
import type { InventoryItem } from '../types'

const lista = ref<InventoryItem[]>([])
const cargando = ref(false)
const modalAbierto = ref(false)
const editandoId = ref<string | null>(null)
const form = reactive({ name: '', category: '', unit: '', quantity: '0', minQuantity: '0', notes: '' })

/**
 * "Inventario" — igual a `loadInventory()`/`openInventoryItem()`/
 * `saveInv()`/`adjustInv()`/`deleteInv()` de index.html:10216-10439.
 * Compartido con Farmacia: su botón "+ Nuevo artículo" abre este mismo
 * modal (`openInventoryItem(null)`, index.html:10279) antes de poder
 * recibir mercadería con lote.
 */
export function useInventario() {
  async function cargar(): Promise<void> {
    cargando.value = true
    try {
      lista.value = await cargarInventario()
    } finally {
      cargando.value = false
    }
  }

  function abrirNuevo(): void {
    editandoId.value = null
    form.name = ''
    form.category = ''
    form.unit = ''
    form.quantity = '0'
    form.minQuantity = '0'
    form.notes = ''
    modalAbierto.value = true
  }

  function abrirEditar(id: string): void {
    const item = lista.value.find((i) => i.id === id)
    if (!item) return
    editandoId.value = id
    form.name = item.name
    form.category = item.category || ''
    form.unit = item.unit || ''
    form.quantity = String(item.quantity ?? 0)
    form.minQuantity = String(item.min_quantity ?? 0)
    form.notes = item.notes || ''
    modalAbierto.value = true
  }

  function cerrar(): void {
    modalAbierto.value = false
  }

  async function guardar(): Promise<{ ok: boolean; error?: string }> {
    const nombre = form.name.trim()
    if (!nombre) return { ok: false, error: 'Poné el nombre' }
    try {
      await guardarInventario(editandoId.value, {
        name: nombre,
        category: form.category.trim() || null,
        unit: form.unit.trim() || null,
        quantity: Number(form.quantity) || 0,
        minQuantity: Number(form.minQuantity) || 0,
        notes: form.notes.trim() || null,
      })
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Error' }
    }
    cerrar()
    await cargar()
    return { ok: true }
  }

  async function ajustar(id: string, delta: number): Promise<void> {
    await ajustarInventario(id, delta)
    await cargar()
  }

  async function eliminar(id: string): Promise<void> {
    await eliminarInventario(id)
    await cargar()
  }

  return { lista, cargando, modalAbierto, editandoId, form, cargar, abrirNuevo, abrirEditar, cerrar, guardar, ajustar, eliminar }
}
