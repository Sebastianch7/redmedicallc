import { ref } from 'vue'
import { cargarExamenesYResultados } from '../api'
import type { ExamOrderResumen, ExamResultResumen } from '../types'

const modalAbierto = ref(false)
const cargando = ref(false)
const ordenes = ref<ExamOrderResumen[]>([])
const resultados = ref<ExamResultResumen[]>([])

/** "Ver exámenes y resultados" — igual a `openPatientExams()` de index.html:4960-4991. */
export function useExamenesResultados() {
  async function abrir(patientId: string): Promise<void> {
    modalAbierto.value = true
    cargando.value = true
    try {
      const r = await cargarExamenesYResultados(patientId)
      ordenes.value = r.ordenes
      resultados.value = r.resultados
    } finally {
      cargando.value = false
    }
  }

  function cerrar(): void {
    modalAbierto.value = false
  }

  return { modalAbierto, cargando, ordenes, resultados, abrir, cerrar }
}
