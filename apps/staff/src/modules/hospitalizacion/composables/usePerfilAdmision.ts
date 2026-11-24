import { ref } from 'vue'
import type { Encuentro } from '@redmedica/domain-encuentro'
import * as api from '../api'
import { cargarMedicamentos, cargarNotas } from '../../urgencia/api'
import type { MedicationOrder, NotaClinica } from '../../urgencia/types'
import type { PatientAntecedente } from '../types'

/**
 * Datos de solo lectura de la pestaña "Perfil" — igual a `loadAdmPerfil()`
 * de index.html:8462-8483. Los paneles de "Medicamentos"/"evolución" reusan
 * `cargarMedicamentos()`/`cargarNotas()` de `modules/urgencia` tal cual —
 * ya son genéricos por `Encuentro` (`encCol()`/`encLink()`), sin necesidad
 * de duplicarlos acá (primer caso real de reuso entre ER y hospitalización,
 * antes incluso de T4.hosp.2).
 */
const antecedentes = ref<PatientAntecedente[]>([])
const ultimaEvolucionMedica = ref<NotaClinica | null>(null)
/** Igual a `nurseNotes` de `loadAdmPerfil()` (index.html:8477): todas las notas de enfermería, ya ordenadas desc. */
const notasEnfermeria = ref<NotaClinica[]>([])
const medicamentos = ref<MedicationOrder[]>([])
const cargando = ref(false)

export function usePerfilAdmision() {
  async function cargar(enc: Encuentro): Promise<void> {
    cargando.value = true
    const [ant, notasEvolucion, notasEnf, meds] = await Promise.all([api.cargarAntecedentesResumen(enc.patientId), cargarNotas(enc, 'evolucion'), cargarNotas(enc, 'enfermeria'), cargarMedicamentos(enc)])
    antecedentes.value = ant
    ultimaEvolucionMedica.value = notasEvolucion[0] || null
    notasEnfermeria.value = notasEnf
    medicamentos.value = meds
    cargando.value = false
  }

  return { antecedentes, ultimaEvolucionMedica, notasEnfermeria, medicamentos, cargando, cargar }
}
