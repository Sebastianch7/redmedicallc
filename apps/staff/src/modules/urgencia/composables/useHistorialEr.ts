import { ref } from 'vue'
import * as api from '../api'
import type { EpisodioHistorial } from '../types'

/** Igual a `loadERHistorial()` de index.html:6987-7020 (sin el mini-resumen combinado de "Dato médico", que pertenece a T4.pac). */
const episodios = ref<EpisodioHistorial[]>([])
const cargando = ref(false)

export function useHistorialEr() {
  async function cargar(patientId: string, currentVisitId: string): Promise<void> {
    cargando.value = true
    episodios.value = await api.cargarHistorial(patientId, currentVisitId)
    cargando.value = false
  }

  return { episodios, cargando, cargar }
}
