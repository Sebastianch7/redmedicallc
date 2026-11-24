import { computed, ref } from 'vue'
import * as api from '../api'
import { CHARGE_CATS } from '../constants'
import type { CargoFacturado } from '../types'

/** Igual a `loadCuentaER()` de index.html:6780-6799. */
const cargos = ref<CargoFacturado[]>([])
const cargando = ref(false)

export interface GrupoCargos {
  categoria: string
  nombre: string
  filas: CargoFacturado[]
  subtotal: number
}

export function useCuentaER() {
  async function cargar(erVisitId: string): Promise<void> {
    cargando.value = true
    cargos.value = await api.cargarCuentaER(erVisitId)
    cargando.value = false
  }

  const moneda = computed(() => cargos.value[0]?.currency || 'USD')

  /** Igual al agrupado por categoría de `loadCuentaER()`. */
  const grupos = computed<GrupoCargos[]>(() => {
    const porCategoria = new Map<string, CargoFacturado[]>()
    for (const c of cargos.value) {
      const k = c.category || 'otros'
      if (!porCategoria.has(k)) porCategoria.set(k, [])
      porCategoria.get(k)!.push(c)
    }
    return [...porCategoria.entries()].map(([categoria, filas]) => ({
      categoria,
      nombre: CHARGE_CATS[categoria] || categoria,
      filas,
      subtotal: filas.reduce((acc, f) => acc + (Number(f.amount) || 0), 0),
    }))
  })

  const total = computed(() => cargos.value.reduce((acc, c) => acc + (Number(c.amount) || 0), 0))

  return { cargos, cargando, moneda, grupos, total, cargar }
}
