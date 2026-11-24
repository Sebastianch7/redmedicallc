import { reactive, ref } from 'vue'
import type { Encuentro } from '@redmedica/domain-encuentro'
import * as api from '../api'
import type { Interconsulta } from '../types'

/** Igual a `loadInterconsultas()`/`openInterconsulta()`/`saveInterconsulta()`/`delIndExam()` de index.html:6832-6859 y :7508. */
const interconsultas = ref<Interconsulta[]>([])
const cargando = ref(false)
const form = reactive({ especialidad: 'Medicina Interna', motivo: '' })

export function useInterconsultor() {
  async function cargar(enc: Encuentro): Promise<void> {
    cargando.value = true
    interconsultas.value = await api.cargarInterconsultas(enc)
    cargando.value = false
  }

  async function solicitar(enc: Encuentro, profId: string | null): Promise<boolean> {
    try {
      await api.crearInterconsulta(enc, form.especialidad, form.motivo, profId)
    } catch {
      return false
    }
    form.motivo = ''
    await cargar(enc)
    return true
  }

  async function eliminar(enc: Encuentro, id: string): Promise<void> {
    try {
      await api.eliminarInterconsulta(id)
    } catch {
      return
    }
    await cargar(enc)
  }

  return { interconsultas, cargando, form, cargar, solicitar, eliminar }
}
