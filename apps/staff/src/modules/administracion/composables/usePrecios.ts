import { computed, reactive, ref } from 'vue'
import { tienePermiso } from '../../../core/roleAccess'
import { parsearPreciosExcel } from '../helpers'
import { activarPrecio, cargarPrecios, guardarPrecio, importarPreciosLote } from '../api'
import type { PriceItem, ResultadoParsePrecios } from '../types'

const lista = ref<PriceItem[]>([])
const cargando = ref(false)
const modalAbierto = ref(false)
const editandoId = ref<string | null>(null)
const form = reactive({ name: '', category: 'otro', code: '', price: '', currency: 'USD' })

const modalImportarAbierto = ref(false)
const textoImportar = ref('')
const monedaImportar = ref('USD')
const previsualizacion = ref<ResultadoParsePrecios | null>(null)

/**
 * "Lista de precios" — igual a `loadPrecios()`/`precioEditar()`/
 * `precioGuardar()`/`precioActivar()` (index.html:9425-9528) y a "Pegar
 * desde Excel" (`preciosImportar()`/`preciosParsear()`/
 * `preciosPrevisualizar()`/`preciosGuardarLote()`, index.html:9530-9610).
 *
 * **Simplificación deliberada:** `precioEditar(id)` en el original vuelve a
 * pedir la fila a Supabase aunque `loadPrecios()` ya la tiene en memoria
 * (mismo `select('*')`, mismas columnas) — acá se reusa la fila ya cargada
 * en `lista`, mismo dato mostrado, sin el viaje de red redundante.
 */
export function usePrecios() {
  const puedeEditar = computed(() => tienePermiso('precios_editar'))

  async function cargar(): Promise<void> {
    cargando.value = true
    try {
      lista.value = await cargarPrecios()
    } finally {
      cargando.value = false
    }
  }

  function abrirNuevo(): void {
    editandoId.value = null
    form.name = ''
    form.category = 'otro'
    form.code = ''
    form.price = ''
    // El original precarga `state.org.currency` si existe; `OrganizationInfo` acá no
    // porta ese campo (no se usa en ningún otro lado todavía), así que el default
    // queda fijo en 'USD' — el campo sigue siendo editable a mano en el modal.
    form.currency = 'USD'
    modalAbierto.value = true
  }

  function abrirEditar(id: string): void {
    const item = lista.value.find((p) => p.id === id)
    if (!item) return
    editandoId.value = id
    form.name = item.name
    form.category = item.category
    form.code = item.code || ''
    form.price = String(item.price)
    form.currency = item.currency || 'USD'
    modalAbierto.value = true
  }

  function cerrar(): void {
    modalAbierto.value = false
  }

  async function guardar(): Promise<{ ok: boolean; error?: string }> {
    const nombre = form.name.trim()
    const precio = parseFloat(form.price)
    if (!nombre) return { ok: false, error: 'Poné el nombre del ítem.' }
    if (!(precio >= 0)) return { ok: false, error: 'Poné un precio válido.' }
    try {
      await guardarPrecio(editandoId.value, { name: nombre, category: form.category, code: form.code.trim() || null, price: precio, currency: (form.currency.trim() || 'USD').toUpperCase() })
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'No se pudo guardar' }
    }
    cerrar()
    await cargar()
    return { ok: true }
  }

  async function activar(id: string, valor: boolean): Promise<void> {
    await activarPrecio(id, valor)
    await cargar()
  }

  function abrirImportar(): void {
    textoImportar.value = ''
    previsualizacion.value = null
    monedaImportar.value = 'USD'
    modalImportarAbierto.value = true
  }

  function cerrarImportar(): void {
    modalImportarAbierto.value = false
  }

  function previsualizar(): void {
    previsualizacion.value = parsearPreciosExcel(textoImportar.value)
  }

  async function guardarLote(): Promise<{ ok: boolean; cantidad?: number; error?: string }> {
    const r = previsualizacion.value || parsearPreciosExcel(textoImportar.value)
    if (!r.filas.length) return { ok: false, error: 'No hay nada para guardar.' }
    try {
      await importarPreciosLote(r.filas, (monedaImportar.value.trim() || 'USD').toUpperCase())
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'No se pudo guardar' }
    }
    cerrarImportar()
    await cargar()
    return { ok: true, cantidad: r.filas.length }
  }

  /** Igual a `preciosExportar()` de index.html:9612-9623. */
  function exportarCsv(): void {
    const filas = lista.value.map((p) => [p.name, p.price, p.category, p.code || '', p.currency || 'USD', p.active ? 'activo' : 'inactivo'])
    const csv = ['Nombre;Precio;Categoria;Codigo;Moneda;Estado'].concat(filas.map((f) => f.map((x) => String(x ?? '').replace(/;/g, ',')).join(';'))).join('\n')
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'lista-precios-' + new Date().toISOString().slice(0, 10) + '.csv'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  return {
    lista,
    cargando,
    puedeEditar,
    modalAbierto,
    editandoId,
    form,
    modalImportarAbierto,
    textoImportar,
    monedaImportar,
    previsualizacion,
    cargar,
    abrirNuevo,
    abrirEditar,
    cerrar,
    guardar,
    activar,
    abrirImportar,
    cerrarImportar,
    previsualizar,
    guardarLote,
    exportarCsv,
  }
}
