import { ref } from 'vue'
import type { Encuentro } from '@redmedica/domain-encuentro'
import * as api from '../api'
import type { OrdenExamenItem } from '../types'

/** Igual a `loadEnfExams()` de index.html:7623-7630 — lectura, sin agregar (eso es "Órdenes de examen" del médico). */
const examenes = ref<OrdenExamenItem[]>([])
const cargando = ref(false)

export function useExamenesEnfermeria() {
  async function cargar(enc: Encuentro): Promise<void> {
    cargando.value = true
    examenes.value = await api.cargarExamenesEnfermeria(enc)
    cargando.value = false
  }

  return { examenes, cargando, cargar }
}
