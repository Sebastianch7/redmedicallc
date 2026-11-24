import { reactive, ref } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { agregarAntecedente, cargarAntecedentesResumen, eliminarAntecedente } from '../api'
import type { PatientAntecedente, TipoAntecedente } from '../types'

const antecedentes = ref<PatientAntecedente[]>([])
const cargando = ref(false)
const form = reactive({ kind: 'ALERGIAS' as TipoAntecedente, title: '', observations: '' })

/**
 * "Evolución médica → Antecedentes" — igual a `loadAntecedentes()`/
 * `addAntecedente()`/`delAntecedente()` de index.html:7733-7749.
 */
export function useAntecedentesAdm() {
  const { toast } = useNotify()

  async function cargar(patientId: string): Promise<void> {
    cargando.value = true
    try {
      antecedentes.value = await cargarAntecedentesResumen(patientId)
    } finally {
      cargando.value = false
    }
  }

  /** Igual a `addAntecedente()` de index.html:7740-7746 (exige título u observaciones, igual al original). */
  async function agregar(patientId: string): Promise<void> {
    const title = form.title.trim()
    const observations = form.observations.trim()
    if (!title && !observations) {
      toast('Poné al menos un título', 'err')
      return
    }
    try {
      await agregarAntecedente(patientId, form.kind, title, observations)
    } catch (e) {
      toast(e instanceof Error ? 'Error: ' + e.message : 'Error', 'err')
      return
    }
    form.title = ''
    form.observations = ''
    toast('Antecedente agregado', 'ok')
    await cargar(patientId)
  }

  /** Igual a `delAntecedente()` de index.html:7748 (`confirm()` nativo). */
  async function eliminar(patientId: string, id: string): Promise<void> {
    if (!confirm('¿Eliminar este antecedente?')) return
    await eliminarAntecedente(id)
    await cargar(patientId)
  }

  return { antecedentes, cargando, form, cargar, agregar, eliminar }
}
