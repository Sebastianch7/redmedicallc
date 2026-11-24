import { computed, reactive, ref } from 'vue'
import type { Encuentro } from '@redmedica/domain-encuentro'
import * as api from '../api'
import { resumenBalanceHidrico } from '../helpers'
import type { FluidBalanceEntry, TipoBalanceHidrico } from '../types'

/** Igual a `loadFluid()`/`saveFluid()`/`delFluid()` de index.html:8648-8669. */
const registros = ref<FluidBalanceEntry[]>([])
const cargando = ref(false)

interface FormBalance {
  kind: TipoBalanceHidrico
  concept: string
  amount: string
}

function formVacio(): FormBalance {
  return { kind: 'ingreso', concept: '', amount: '' }
}

const form = reactive<FormBalance>(formVacio())

export function useBalanceHidrico() {
  async function cargar(enc: Encuentro): Promise<void> {
    cargando.value = true
    registros.value = await api.cargarBalanceHidrico(enc)
    cargando.value = false
  }

  const resumen = computed(() => resumenBalanceHidrico(registros.value))

  /** Igual a `saveFluid()` de index.html:8660-8666. */
  async function agregar(enc: Encuentro): Promise<{ ok: boolean; error?: string }> {
    const amount = form.amount === '' ? NaN : parseFloat(form.amount)
    if (Number.isNaN(amount)) return { ok: false, error: 'Poné la cantidad en ml' }
    try {
      await api.agregarBalanceHidrico(enc, { kind: form.kind, concept: form.concept, amountMl: amount })
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'No se pudo registrar' }
    }
    form.concept = ''
    form.amount = ''
    await cargar(enc)
    return { ok: true }
  }

  /** Igual a `delFluid()` de index.html:8668 — sin `confirm()`, igual que el original. */
  async function eliminar(enc: Encuentro, id: string): Promise<void> {
    try {
      await api.eliminarBalanceHidrico(id)
    } catch {
      return
    }
    await cargar(enc)
  }

  return { registros, cargando, form, resumen, cargar, agregar, eliminar }
}
