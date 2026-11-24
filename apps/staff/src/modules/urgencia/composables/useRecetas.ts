import { ref } from 'vue'
import type { EncuentroDocumento } from '@redmedica/domain-encuentro'
import * as api from '../api'
import { useRxRevisar } from './useRxRevisar'
import type { ItemReceta, Receta } from '../types'

/** Igual a `openRxEditor()`/`collectRxItems()`/`saveRx()`/`deleteRx()` de index.html:5472-5666. Las ayudas (buscador, dosis pediátrica, "Mis recetas") viven en `ModalRecetaEditor.vue`. */
const recetas = ref<Receta[]>([])
const cargando = ref(false)

const editorAbierto = ref(false)
const rxIdActual = ref<string | null>(null)
const items = ref<ItemReceta[]>([])
const notas = ref('')
const guardando = ref(false)
const error = ref<string | null>(null)

function filaVacia(): ItemReceta {
  return { medication: '', dose: '', instructions: '' }
}

export function useRecetas() {
  const { revisar } = useRxRevisar()

  async function cargar(enc: EncuentroDocumento): Promise<void> {
    cargando.value = true
    recetas.value = await api.cargarRecetas(enc)
    cargando.value = false
  }

  function abrirNueva(): void {
    rxIdActual.value = null
    items.value = [filaVacia()]
    notas.value = ''
    error.value = null
    editorAbierto.value = true
  }

  function abrirEditar(r: Receta): void {
    rxIdActual.value = r.id
    items.value = r.items.length ? r.items.map((it) => ({ ...it })) : [filaVacia()]
    notas.value = r.notes || ''
    error.value = null
    editorAbierto.value = true
  }

  function cerrarEditor(): void {
    editorAbierto.value = false
  }

  function agregarFila(): void {
    items.value.push(filaVacia())
  }

  function quitarFila(i: number): void {
    items.value.splice(i, 1)
  }

  /** Igual a `saveRx()` de index.html:5645-5659 — revisa primero (`rxRevisar()`), guarda solo si el médico decide seguir. */
  async function guardar(enc: EncuentroDocumento): Promise<{ ok: boolean; fallo?: boolean; id?: string }> {
    error.value = null
    const validos = items.value.map((it) => ({ medication: it.medication.trim(), dose: it.dose.trim(), instructions: it.instructions.trim() })).filter((it) => it.medication)
    if (!validos.length) {
      error.value = 'Agregá al menos un medicamento'
      return { ok: false }
    }
    const { seguir, fallo } = await revisar(enc.patientId, validos)
    if (!seguir) return { ok: false }

    guardando.value = true
    let id: string
    try {
      id = await api.guardarReceta(enc, rxIdActual.value, validos, notas.value)
    } catch (e) {
      guardando.value = false
      error.value = e instanceof Error ? e.message : 'No se pudo guardar'
      return { ok: false, fallo }
    }
    guardando.value = false
    editorAbierto.value = false
    await cargar(enc)
    return { ok: true, fallo, id }
  }

  async function eliminar(enc: EncuentroDocumento): Promise<boolean> {
    if (!rxIdActual.value) return false
    if (!confirm('¿Eliminar esta receta?')) return false
    try {
      await api.eliminarReceta(rxIdActual.value)
    } catch {
      return false
    }
    editorAbierto.value = false
    await cargar(enc)
    return true
  }

  return { recetas, cargando, editorAbierto, rxIdActual, items, notas, guardando, error, cargar, abrirNueva, abrirEditar, cerrarEditor, agregarFila, quitarFila, guardar, eliminar }
}
