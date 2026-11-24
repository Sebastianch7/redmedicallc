import { computed, reactive, ref } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { useEstadoStaff } from '../../../core/estado'
import { auditLogger } from '../../../core/audit'
import { calcularIMC } from '../helpers'
import { cargarConsulta, cargarConsultasPrevias, cargarFichaPaciente, eliminarConsulta, guardarConsulta, marcarCitaAtendida } from '../api'
import type { Consultation, EpisodioConsulta, Paciente } from '../types'

const abierta = ref(false)
const patientId = ref<string | null>(null)
const paciente = ref<Paciente | null>(null)
const consultId = ref<string | null>(null)
/** Cita de la agenda desde la que se abrió ("Realizar atención"): habilita "Guardar e ir a agenda ✓". */
const apptId = ref<string | null>(null)
const consultedAtOriginal = ref<string | null>(null)
const previas = ref<EpisodioConsulta[]>([])
const cargando = ref(false)
const guardando = ref(false)

const form = reactive({ reason: '', anamnesis: '', weightKg: '', heightCm: '', bloodPressure: '', heartRate: '', temperatureC: '', physicalExam: '', diagnosis: '', indications: '' })

/**
 * "Editor de consulta" (T4.pac.5) — igual a `openConsultation()`/
 * `saveConsultation()`/`deleteConsultation()`/`calcIMC()` de
 * index.html:4855-5044 y :5355-5369.
 *
 * El diagnóstico usa el buscador CIE-10 compartido (`BotonCie10.vue`).
 * "Recetas y órdenes de examen" de la consulta reusan `PanelRecetas`/
 * `PanelOrdenesExamen` de Urgencia con un `EncuentroDocumento` de tipo
 * `consulta` (`@redmedica/domain-encuentro`), que guarda `consultation_id`
 * — sin cargar la orden a la cuenta, igual a `saveExam()`. Siguen sin
 * migrar "Certificado"/"Consentimiento" de la barra de herramientas
 * (dependen de pantallas que tampoco existen todavía en Urgencia). El profesional que firma la consulta es siempre el del
 * usuario logueado (`myProfId`), igual al campo oculto `c-prof` del
 * original — no hay selector de médico en esta pantalla.
 */
export function useConsulta() {
  const { toast } = useNotify()
  const { myProfId } = useEstadoStaff()

  const editando = computed(() => !!consultId.value)
  const imc = computed(() => calcularIMC(form.weightKg ? Number(form.weightKg) : null, form.heightCm ? Number(form.heightCm) : null))

  function formVacio(): void {
    form.reason = ''
    form.anamnesis = ''
    form.weightKg = ''
    form.heightCm = ''
    form.bloodPressure = ''
    form.heartRate = ''
    form.temperatureC = ''
    form.physicalExam = ''
    form.diagnosis = ''
    form.indications = ''
  }

  function cargarForm(c: Consultation): void {
    form.reason = c.reason || ''
    form.anamnesis = c.anamnesis || ''
    form.weightKg = c.weight_kg != null ? String(c.weight_kg) : ''
    form.heightCm = c.height_cm != null ? String(c.height_cm) : ''
    form.bloodPressure = c.blood_pressure || ''
    form.heartRate = c.heart_rate != null ? String(c.heart_rate) : ''
    form.temperatureC = c.temperature_c != null ? String(c.temperature_c) : ''
    form.physicalExam = c.physical_exam || ''
    form.diagnosis = c.diagnosis || ''
    form.indications = c.indications || ''
  }

  /** Igual a `openConsultation(patientId, consultId, apptId)` de index.html:4855-4863, :4953-4956. */
  async function abrir(pid: string, cid: string | null, cita: string | null = null): Promise<void> {
    patientId.value = pid
    consultId.value = cid
    apptId.value = cita
    consultedAtOriginal.value = null
    abierta.value = true
    cargando.value = true
    formVacio()
    try {
      paciente.value = await cargarFichaPaciente(pid)
      if (cid) {
        const c = await cargarConsulta(cid)
        if (c) {
          cargarForm(c)
          consultedAtOriginal.value = c.consulted_at
          void auditLogger.recordReadAudit('ver_consulta', 'consultation', cid, pid, 'Abrió una consulta ya registrada')
        }
      }
      previas.value = await cargarConsultasPrevias(pid, cid)
    } finally {
      cargando.value = false
    }
  }

  /** Igual al `if(p) p.medical_history=hist...` de `saveMedAntecedentes()`, index.html:5012 — refresca el banner sin recargar todo. */
  function actualizarAntecedentes(medicalHistory: string | null, allergies: string | null): void {
    if (!paciente.value) return
    paciente.value.medical_history = medicalHistory
    paciente.value.allergies = allergies
  }

  function cerrar(): void {
    abierta.value = false
    patientId.value = null
    paciente.value = null
    consultId.value = null
    apptId.value = null
  }

  /**
   * Igual a `saveConsultation()` de index.html:4985-5016. Con `finalizar`
   * (botón "Guardar e ir a agenda ✓", solo si se abrió desde una cita) además
   * marca la cita como `atendida`, igual a la rama `opts.finalize` del original.
   */
  async function guardar(finalizar = false): Promise<{ ok: boolean; error?: string; finalizada?: boolean }> {
    if (!patientId.value) return { ok: false }
    guardando.value = true
    try {
      const guardada = await guardarConsulta(consultId.value, patientId.value, {
        professionalId: myProfId.value,
        consultedAt: consultedAtOriginal.value || new Date().toISOString(),
        reason: form.reason,
        anamnesis: form.anamnesis,
        weightKg: form.weightKg ? Number(form.weightKg) : null,
        heightCm: form.heightCm ? Number(form.heightCm) : null,
        bloodPressure: form.bloodPressure,
        heartRate: form.heartRate ? Number(form.heartRate) : null,
        temperatureC: form.temperatureC ? Number(form.temperatureC) : null,
        physicalExam: form.physicalExam,
        diagnosis: form.diagnosis,
        indications: form.indications,
      })
      consultId.value = guardada.id
      consultedAtOriginal.value = guardada.consulted_at
      if (finalizar && apptId.value) {
        await marcarCitaAtendida(apptId.value)
        return { ok: true, finalizada: true }
      }
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'No se pudo guardar' }
    } finally {
      guardando.value = false
    }
    return { ok: true }
  }

  /** Igual a `deleteConsultation()` (botón del `modal-foot`, index.html:4943; el `confirm()` lo pide el componente). */
  async function eliminar(): Promise<void> {
    if (!consultId.value || !patientId.value) return
    if (!confirm('¿Eliminar esta consulta?')) return
    try {
      await eliminarConsulta(consultId.value)
    } catch (e) {
      toast(e instanceof Error ? 'No se pudo eliminar: ' + e.message : 'No se pudo eliminar', 'err')
      return
    }
    toast('Consulta eliminada', 'ok')
    cerrar()
  }

  return { abierta, patientId, paciente, consultId, apptId, editando, previas, cargando, guardando, form, imc, abrir, cerrar, guardar, eliminar, actualizarAntecedentes }
}
