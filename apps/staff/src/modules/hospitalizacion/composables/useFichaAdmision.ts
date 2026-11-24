import { computed, ref } from 'vue'
import type { Encuentro } from '@redmedica/domain-encuentro'
import * as api from '../api'
import { useHospitalizados } from './useHospitalizados'
import { auditLogger } from '../../../core/audit'
import type { AdmisionFicha, TabAdmision } from '../types'

/**
 * La ficha de una hospitalización con pestañas — igual a `enc`/`openAdmFicha()`/
 * `closeAdmFicha()`/`admTab()` de index.html:8200-8241 y :8485-8501. Mismo
 * patrón que `useFichaER()` — de las 8 pestañas, solo "Perfil" tiene
 * contenido real todavía (T4.hosp.1); el resto avisa hasta su propia tarea.
 */
const abierta = ref(false)
const admision = ref<AdmisionFicha | null>(null)
const tabActiva = ref<TabAdmision>('perfil')
const cargando = ref(false)

export function useFichaAdmision() {
  const enc = computed<Encuentro | null>(() => (admision.value ? { kind: 'adm', id: admision.value.id, patientId: admision.value.patient_id, professionalId: admision.value.professional_id } : null))

  /** Igual a `openAdmFicha()` de index.html:8200-8208 (el resto de los `load*()` de ese bloque quedan a cargo de cada pestaña cuando se monta). */
  async function abrir(id: string): Promise<void> {
    cargando.value = true
    const a = await api.cargarAdmision(id)
    cargando.value = false
    if (!a) return
    admision.value = a
    tabActiva.value = 'perfil'
    abierta.value = true
    void auditLogger.recordReadAudit('ver_hospitalizacion', 'admission', a.id, a.patient_id, 'Abrió la ficha de hospitalización de ' + (a.patients?.name || ''))
  }

  /** Igual a `closeAdmFicha()` — vuelve al listado y lo refresca. */
  async function cerrar(): Promise<void> {
    abierta.value = false
    admision.value = null
    const { cargar } = useHospitalizados()
    await cargar()
  }

  function cambiarTab(t: TabAdmision): void {
    tabActiva.value = t
  }

  /** Igual a `saveAdmData()` de index.html:8697-8703. */
  async function guardarDatos(professionalId: string | null, room: string, bed: string, reason: string, diagnosis: string): Promise<boolean> {
    if (!admision.value) return false
    try {
      await api.guardarDatosAdmision(admision.value.id, { professionalId, room, bed, reason, diagnosis })
    } catch {
      return false
    }
    admision.value.professional_id = professionalId
    admision.value.room = room.trim() || null
    admision.value.bed = bed.trim() || null
    admision.value.reason = reason.trim() || null
    admision.value.diagnosis = diagnosis.trim() || null
    return true
  }

  return { abierta, admision, tabActiva, cargando, enc, abrir, cerrar, cambiarTab, guardarDatos }
}
