import { reactive, ref } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { guardarAntecedentesMedicos } from '../api'

const modalAbierto = ref(false)
const patientIdActivo = ref<string | null>(null)
const form = reactive({ medicalHistory: '', allergies: '' })
const guardando = ref(false)

/** "Antecedentes médicos del paciente" (desde el editor de consulta) — igual a `openMedAntecedentes()`/`saveMedAntecedentes()` de index.html:4993-5018. */
export function useAntecedentesMedicos() {
  const { toast } = useNotify()

  function abrir(patientId: string, medicalHistory: string, allergies: string): void {
    patientIdActivo.value = patientId
    form.medicalHistory = medicalHistory
    form.allergies = allergies
    modalAbierto.value = true
  }

  function cerrar(): void {
    modalAbierto.value = false
  }

  async function guardar(): Promise<{ ok: boolean; medicalHistory: string | null; allergies: string | null }> {
    if (!patientIdActivo.value) return { ok: false, medicalHistory: null, allergies: null }
    const hist = form.medicalHistory.trim() || null
    const allerg = form.allergies.trim() || null
    guardando.value = true
    try {
      await guardarAntecedentesMedicos(patientIdActivo.value, hist, allerg)
    } catch (e) {
      toast(e instanceof Error ? 'Error: ' + e.message : 'Error', 'err')
      return { ok: false, medicalHistory: null, allergies: null }
    } finally {
      guardando.value = false
    }
    cerrar()
    toast('Antecedentes guardados', 'ok')
    return { ok: true, medicalHistory: hist, allergies: allerg }
  }

  return { modalAbierto, form, guardando, abrir, cerrar, guardar }
}
