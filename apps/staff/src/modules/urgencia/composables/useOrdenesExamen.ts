import { reactive, ref } from 'vue'
import type { EncuentroDocumento } from '@redmedica/domain-encuentro'
import * as api from '../api'
import type { CategoriaExamen, OrdenExamenItem } from '../types'

/**
 * Igual a `quickAddExam()` de index.html:7572-7599 — la rama manual sin
 * canasta ni catálogo, y sin las interconsultas (esas van en la pestaña
 * Interconsultor). Mismo efecto colateral de facturación que
 * `useMedicamentos.ts` (`cargar_a_cuenta`, T4.urg.6) — salvo en una consulta,
 * donde `saveExam()` (index.html:5666) guarda la orden sin cargarla a la cuenta.
 */
const ordenes = ref<OrdenExamenItem[]>([])
const cargando = ref(false)
const form = reactive({ name: '', category: 'laboratorio' as CategoriaExamen })

export function useOrdenesExamen() {
  async function cargar(enc: EncuentroDocumento): Promise<void> {
    cargando.value = true
    ordenes.value = await api.cargarOrdenesExamen(enc)
    cargando.value = false
  }

  async function agregar(enc: EncuentroDocumento): Promise<{ ok: boolean; error?: string; avisoCarga?: string }> {
    const nombre = form.name.trim()
    if (!nombre) return { ok: false, error: 'Escribí el examen' }
    try {
      await api.agregarOrdenExamen(enc, nombre, form.category)
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'No se pudo solicitar' }
    }
    form.name = ''
    await cargar(enc)
    if (enc.kind === 'consulta') return { ok: true }
    const cargo = await api.cargarACuenta(enc, 'examen', nombre, form.category)
    return { ok: true, avisoCarga: cargo.mensaje }
  }

  return { ordenes, cargando, form, cargar, agregar }
}
