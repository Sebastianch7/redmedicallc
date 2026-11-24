import { ref } from 'vue'
import type { Encuentro } from '@redmedica/domain-encuentro'
import * as api from '../api'
import type { MedicamentoEnfermeria } from '../types'

/** Igual a `loadEnfMeds()`/`setMedStatus()` de index.html:7602-7621 y :7775-7802. */
const medicamentos = ref<MedicamentoEnfermeria[]>([])
const cargando = ref(false)

export function useMedicamentosEnfermeria() {
  async function cargar(enc: Encuentro): Promise<void> {
    cargando.value = true
    medicamentos.value = await api.cargarMedicamentosEnfermeria(enc)
    cargando.value = false
  }

  async function ejecutar(enc: Encuentro, id: string, status: 'administrado' | 'pendiente'): Promise<api.ResultadoEjecutarMedicamento> {
    const r = await api.ejecutarMedicamento(id, status)
    await cargar(enc)
    return r
  }

  return { medicamentos, cargando, cargar, ejecutar }
}
