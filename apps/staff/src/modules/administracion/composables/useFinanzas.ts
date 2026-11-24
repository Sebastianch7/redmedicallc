import { ref } from 'vue'
import { cargarFinanzas } from '../api'
import type { DatosFinanzas, RangoFechas } from '../types'

const datos = ref<DatosFinanzas | null>(null)
const cargando = ref(false)

/** "Finanzas" — igual a la parte de `loadAdmin()` de index.html:9183-9187, :9236-9248. */
export function useFinanzas() {
  async function cargar(rango: RangoFechas): Promise<void> {
    cargando.value = true
    try {
      datos.value = await cargarFinanzas(rango)
    } finally {
      cargando.value = false
    }
  }

  return { datos, cargando, cargar }
}
