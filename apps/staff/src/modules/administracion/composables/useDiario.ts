import { ref } from 'vue'
import { cargarDiario } from '../api'
import type { AppointmentRawDiario, DatosDiario } from '../types'

const datos = ref<DatosDiario | null>(null)
const citas = ref<AppointmentRawDiario[]>([])
const cargando = ref(false)

/** "Diario" — igual a la parte de `loadAdmin()` de index.html:9196, :9250-9261. Siempre "hoy". */
export function useDiario() {
  async function cargar(): Promise<void> {
    cargando.value = true
    try {
      const r = await cargarDiario()
      datos.value = r.datos
      citas.value = r.citas
    } finally {
      cargando.value = false
    }
  }

  return { datos, citas, cargando, cargar }
}
