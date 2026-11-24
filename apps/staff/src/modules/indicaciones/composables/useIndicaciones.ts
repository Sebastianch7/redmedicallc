import { computed, ref } from 'vue'
import type { EncuentroDocumento } from '@redmedica/domain-encuentro'
import { useRxRevisar } from '../../urgencia/composables/useRxRevisar'
import { useMedicamentos } from '../../urgencia/composables/useMedicamentos'
import { useOrdenesExamen } from '../../urgencia/composables/useOrdenesExamen'
import { useRecetas } from '../../urgencia/composables/useRecetas'
import * as api from '../api'
import type { Carrito, ItemCarrito, ItemPaquete, Paquete } from '../api'

/** `todo` = consulta (medicamentos + exámenes), `meds` = "Indicar medicamentos", `exams` = "Agregar / pedir paquete" (canasta). */
export type ModoIndicaciones = 'todo' | 'meds' | 'exams'

const abierto = ref(false)
const modo = ref<ModoIndicaciones>('todo')
const enc = ref<EncuentroDocumento | null>(null)
const tab = ref('med')
const busqueda = ref('')
const carrito = ref<Carrito>({ meds: [], examenes: [] })
/** Modo canasta (`exams`): los exámenes se juntan acá y se guardan todos juntos en una orden. */
const canasta = ref<Array<{ name: string; category: string }>>([])
const paquetes = ref<Paquete[]>([])
const ocupado = ref(false)

/**
 * Estado del widget "Indicar medicamentos, laboratorio e imágenes" —
 * igual a `openIndicaciones(ctx, mode)` de index.html:7236-7278 y lo que
 * cuelga de él (carrito, canasta, paquetes). Un solo modal compartido,
 * montado en `App.vue`.
 */
export function useIndicaciones() {
  const { revisar } = useRxRevisar()
  const enCanasta = computed(() => modo.value === 'exams')

  /** Refresca los paneles de la pantalla de atrás (medicamentos / recetas / órdenes), que tienen su propio estado. */
  async function refrescarPaneles(): Promise<void> {
    const e = enc.value
    if (!e) return
    await useOrdenesExamen().cargar(e)
    if (e.kind === 'consulta') await useRecetas().cargar(e)
    else await useMedicamentos().cargar(e)
  }

  async function cargarCarrito(): Promise<void> {
    if (enc.value && !enCanasta.value) carrito.value = await api.cargarCarrito(enc.value)
  }

  async function abrir(e: EncuentroDocumento, m: ModoIndicaciones): Promise<void> {
    enc.value = e
    modo.value = m
    canasta.value = []
    busqueda.value = ''
    tab.value = m === 'exams' ? 'lab' : 'med'
    carrito.value = { meds: [], examenes: [] }
    abierto.value = true
    await cargarCarrito()
  }

  function cerrar(): void {
    abierto.value = false
    void refrescarPaneles()
  }

  /** Devuelve un aviso para mostrar (cargo sin precio, error), o nada. */
  async function agregarMed(name: string, dose: string, route: string): Promise<{ ok: boolean; aviso?: string }> {
    const e = enc.value
    if (!e || ocupado.value) return { ok: false }
    const { seguir } = await revisar(e.patientId, [{ medication: name, dose: dose || '', instructions: '' }])
    if (!seguir) return { ok: false }
    ocupado.value = true
    try {
      const aviso = await api.agregarMedicamentoRapido(e, name, dose, route)
      await cargarCarrito()
      return { ok: true, aviso }
    } catch (err) {
      return { ok: false, aviso: 'Error: ' + (err instanceof Error ? err.message : '') }
    } finally {
      ocupado.value = false
    }
  }

  async function agregarExamen(name: string, category: string): Promise<{ ok: boolean; aviso?: string }> {
    const e = enc.value
    if (!e) return { ok: false }
    if (enCanasta.value) {
      const i = canasta.value.findIndex((x) => x.name === name)
      if (i >= 0) canasta.value.splice(i, 1)
      else canasta.value.push({ name, category })
      return { ok: true }
    }
    if (ocupado.value) return { ok: false }
    ocupado.value = true
    try {
      const aviso = await api.agregarExamenRapido(e, name, category)
      await cargarCarrito()
      return { ok: true, aviso }
    } catch (err) {
      return { ok: false, aviso: 'Error: ' + (err instanceof Error ? err.message : '') }
    } finally {
      ocupado.value = false
    }
  }

  async function guardarCanasta(): Promise<{ ok: boolean; mensaje: string; avisos?: string[] }> {
    const e = enc.value
    if (!e) return { ok: false, mensaje: 'Abrí una atención primero' }
    if (!canasta.value.length) return { ok: false, mensaje: 'Agregá al menos un examen' }
    ocupado.value = true
    try {
      const n = canasta.value.length
      const avisos = await api.guardarCanasta(e, canasta.value)
      canasta.value = []
      cerrar()
      return { ok: true, mensaje: `✓ Solicitud guardada (${n} exámenes)`, avisos }
    } catch (err) {
      return { ok: false, mensaje: 'Error: ' + (err instanceof Error ? err.message : '') }
    } finally {
      ocupado.value = false
    }
  }

  async function quitar(item: ItemCarrito): Promise<void> {
    await api.quitarDelCarrito(item.quitar)
    await cargarCarrito()
  }

  async function cargarPaquetes(): Promise<void> {
    paquetes.value = await api.cargarPaquetes()
  }

  /** Igual a `applyExamPackage()` de index.html:7302-7318: exámenes a la canasta (o pedidos de a uno), medicamentos indicados. */
  async function aplicarPaquete(p: Paquete): Promise<string> {
    const meds = p.items.filter((it) => it.category === 'medicamento')
    const exams = p.items.filter((it) => it.category !== 'medicamento')
    for (const it of exams) {
      if (enCanasta.value) {
        if (!canasta.value.some((x) => x.name === it.name)) canasta.value.push({ name: it.name, category: it.category || 'laboratorio' })
      } else await agregarExamen(it.name, it.category || 'laboratorio')
    }
    for (const m of meds) await agregarMed(m.name, m.dose || '', m.route || '')
    const partes = [exams.length ? exams.length + ' exámenes' : '', meds.length ? meds.length + ' medicamentos' : ''].filter(Boolean)
    return `✓ Paquete "${p.name}" agregado (${partes.join(' + ')})`
  }

  async function guardarPaquete(id: string | null, name: string, items: ItemPaquete[]): Promise<void> {
    await api.guardarPaquete(id, name, items)
    await cargarPaquetes()
  }

  async function eliminarPaquete(id: string): Promise<void> {
    await api.eliminarPaquete(id)
    await cargarPaquetes()
  }

  return { abierto, modo, enc, tab, busqueda, carrito, canasta, paquetes, ocupado, enCanasta, abrir, cerrar, agregarMed, agregarExamen, guardarCanasta, quitar, cargarPaquetes, aplicarPaquete, guardarPaquete, eliminarPaquete }
}
