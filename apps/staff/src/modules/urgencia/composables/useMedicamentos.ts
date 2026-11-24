import { reactive, ref } from 'vue'
import type { Encuentro } from '@redmedica/domain-encuentro'
import * as api from '../api'
import type { MedicationOrder } from '../types'

/**
 * Igual a `loadMeds()`/`addMed()` de index.html:7231-7261 — la rama manual
 * de indicar un medicamento, **sin** el buscador de catálogo/dosis
 * pediátrica de `openIndicaciones()` (widget aparte, no migrado). El efecto
 * colateral de facturación (`chargeItem()`) se hace acá con
 * `api.cargarACuenta()` — riesgo alto (T4.urg.6): si falla, se devuelve el
 * mensaje para que el componente lo muestre, nunca se traga en silencio.
 */
const medicamentos = ref<MedicationOrder[]>([])
const cargando = ref(false)
const form = reactive({ medication: '', dose: '', route: '', frequency: '' })

export function useMedicamentos() {
  async function cargar(enc: Encuentro): Promise<void> {
    cargando.value = true
    medicamentos.value = await api.cargarMedicamentos(enc)
    cargando.value = false
  }

  async function agregar(enc: Encuentro): Promise<{ ok: boolean; error?: string; avisoCarga?: string }> {
    const nombre = form.medication.trim()
    if (!nombre) return { ok: false, error: 'Escribí el medicamento' }
    try {
      await api.agregarMedicamento(enc, form)
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'No se pudo indicar' }
    }
    Object.assign(form, { medication: '', dose: '', route: '', frequency: '' })
    await cargar(enc)
    const cargo = await api.cargarACuenta(enc, 'medicamento', nombre, 'medicamento')
    return { ok: true, avisoCarga: cargo.mensaje }
  }

  return { medicamentos, cargando, form, cargar, agregar }
}
