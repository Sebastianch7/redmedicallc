import { reactive, ref } from 'vue'
import { buscarPacientePorDocumento, cargarFarmacia, entregarFarmacia, ingresarFarmacia } from '../api'
import type { EstadoFarmacia } from '../types'

const estado = ref<EstadoFarmacia | null>(null)
const cargando = ref(false)

const modalIngresoAbierto = ref(false)
const modalEntregaAbierto = ref(false)
const articuloActivo = ref<{ id: string; nombre: string } | null>(null)
const formIngreso = reactive({ lote: '', vencimiento: '', cantidad: '', costo: '', proveedor: '' })
const formEntrega = reactive({ cantidad: '', documento: '', motivo: '' })

/**
 * "Farmacia" — existencias por lote y vencimiento, igual a `loadFarmacia()`/
 * `farmaIngreso()`/`farmaEntrega()` de index.html:10254-10392. El FEFO
 * ("se descuenta del lote que vence primero") lo aplica el RPC
 * `farmacia_dispensar` del lado del servidor — acá nunca se elige el lote,
 * solo se manda la cantidad y se muestra el desglose que el RPC devuelve.
 */
export function useFarmacia() {
  async function cargar(): Promise<void> {
    cargando.value = true
    try {
      estado.value = await cargarFarmacia()
    } finally {
      cargando.value = false
    }
  }

  function abrirIngreso(id: string, nombre: string): void {
    articuloActivo.value = { id, nombre }
    formIngreso.lote = ''
    formIngreso.vencimiento = ''
    formIngreso.cantidad = ''
    formIngreso.costo = ''
    formIngreso.proveedor = ''
    modalIngresoAbierto.value = true
  }

  function cerrarIngreso(): void {
    modalIngresoAbierto.value = false
  }

  /** Igual a `$('fi-go').onclick` de index.html:10343-10354. */
  async function confirmarIngreso(): Promise<{ ok: boolean; error?: string }> {
    if (!articuloActivo.value) return { ok: false }
    const r = await ingresarFarmacia(articuloActivo.value.id, {
      lote: formIngreso.lote.trim(),
      vencimiento: formIngreso.vencimiento || null,
      cantidad: Number(formIngreso.cantidad) || 0,
      costo: formIngreso.costo ? Number(formIngreso.costo) : null,
      proveedor: formIngreso.proveedor.trim() || null,
    })
    if (!r.ok) return { ok: false, error: r.error || 'No se pudo registrar.' }
    cerrarIngreso()
    await cargar()
    return { ok: true }
  }

  function abrirEntrega(id: string, nombre: string): void {
    articuloActivo.value = { id, nombre }
    formEntrega.cantidad = ''
    formEntrega.documento = ''
    formEntrega.motivo = ''
    modalEntregaAbierto.value = true
  }

  function cerrarEntrega(): void {
    modalEntregaAbierto.value = false
  }

  /** Igual a `$('fe-go').onclick` de index.html:10374-10389. */
  async function confirmarEntrega(): Promise<{ ok: boolean; error?: string; mensaje?: string }> {
    if (!articuloActivo.value) return { ok: false }
    let pid: string | null = null
    const doc = formEntrega.documento.trim()
    if (doc) {
      pid = await buscarPacientePorDocumento(doc)
      if (!pid) return { ok: false, error: 'No encontré un paciente con esa cédula en tu clínica.' }
    }
    const r = await entregarFarmacia(articuloActivo.value.id, { cantidad: Number(formEntrega.cantidad) || 0, patientId: pid, motivo: formEntrega.motivo.trim() || null })
    if (!r.ok) return { ok: false, error: r.error || 'No se pudo entregar.' }
    const lotes = (r.lotes || []).map((l) => `${l.cantidad} del lote ${l.lote}`).join(' y ')
    cerrarEntrega()
    await cargar()
    return { ok: true, mensaje: '✓ Entregado: ' + lotes }
  }

  return {
    estado,
    cargando,
    modalIngresoAbierto,
    modalEntregaAbierto,
    articuloActivo,
    formIngreso,
    formEntrega,
    cargar,
    abrirIngreso,
    cerrarIngreso,
    confirmarIngreso,
    abrirEntrega,
    cerrarEntrega,
    confirmarEntrega,
  }
}
