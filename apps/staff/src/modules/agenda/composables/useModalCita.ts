import { reactive, ref } from 'vue'
import * as api from '../api'
import { useAgenda } from './useAgenda'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'
import { usePacientes } from '../../pacientes/composables/usePacientes'
import { useEstadoStaff } from '../../../core/estado'
import { encolarWhatsapp } from '../../../core/whatsapp'
import { tipoDocumentoPorDefecto } from '../../../core/pais'
import { toISO, ymd } from '../fechaCalendario'
import { DURATIONS } from '../constants'
import type { Cita, EstadoCita } from '../types'

export interface PreCita {
  date?: string
  time?: string
  professionalId?: string
  patientId?: string
}

interface FormCita {
  professionalId: string
  patientId: string
  date: string
  time: string
  duracion: number
  motivo: string
  sala: string
  esTele: boolean
  notas: string
  /** '' = no se indicó (la cita queda sin previsión ni tarifa, como antes). */
  prevision: string
  nuevoPacienteAbierto: boolean
  nuevoPacienteNombre: string
  nuevoPacienteDoc: string
  nuevoPacienteDocTipo: string
  nuevoPacienteTelefono: string
}

/**
 * Igual a `openAppointment()`/`saveAppointment()`/`deleteAppointment()`/
 * `repetirCita()`/`setCtype()`/`cambiarEstado()` de index.html:3058-3136,
 * :3413-3418, :3490-3541, :3185-3199 y :4566-4571 — sin sobrecupo al crear/
 * editar a mano (T4.agenda.4 cubrió el sobrecupo del arrastre; acá solo se
 * muestra si la cita ya es sobrecupo) y sin "Realizar atención"/"Iniciar
 * videollamada"/"Perfil"/"Histórico" (dependen de módulos que todavía no
 * existen en `apps/staff` — quedan con un toast).
 */
const abierta = ref(false)
const citaActual = ref<Cita | null>(null)
const guardando = ref(false)
const error = ref<string | null>(null)

const form = reactive<FormCita>({
  professionalId: '',
  patientId: '',
  date: ymd(new Date()),
  time: '09:00',
  duracion: 15,
  motivo: '',
  sala: '',
  esTele: false,
  notas: '',
  prevision: '',
  nuevoPacienteAbierto: false,
  nuevoPacienteNombre: '',
  nuevoPacienteDoc: '',
  nuevoPacienteDocTipo: '',
  nuevoPacienteTelefono: '',
})

/** Encola el WhatsApp automático de "cita agendada" (`PLAN_WHATSAPP_META.md` §5/§6) — no hace nada si `whatsapp_config` no está activo para la organización. */
async function encolarCitaAgendada(patientId: string, professionalId: string, startsAt: string): Promise<void> {
  const { pacientes } = usePacientes()
  const { professionals } = useProfesionales()
  const { org } = useEstadoStaff()
  const p = pacientes.value.find((x) => x.id === patientId)
  if (!p) return
  const prof = professionals.value.find((x) => x.id === professionalId)
  const cuando = new Date(startsAt)
  const dia = cuando.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
  const hora = cuando.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
  await encolarWhatsapp({
    patientId,
    plantilla: 'cita_agendada',
    variables: {
      nombre: p.name || '',
      clinica: org.value?.name || 'la clínica',
      fecha: dia,
      hora,
      profesional: prof?.name || 'su profesional',
    },
    telefono: p.phone,
  })
}

export function useModalCita() {
  function abrir(cita: Cita | null, pre: PreCita = {}): void {
    citaActual.value = cita
    // teléfono y datos del paciente al día (la lista en memoria es de cuando se abrió la sesión)
    if (cita?.patient_id) void usePacientes().refrescarPaciente(cita.patient_id)
    error.value = null
    form.nuevoPacienteAbierto = false
    form.nuevoPacienteNombre = ''
    form.nuevoPacienteDoc = ''
    form.nuevoPacienteDocTipo = tipoDocumentoPorDefecto()
    form.nuevoPacienteTelefono = ''

    if (cita) {
      const start = new Date(cita.starts_at)
      const end = new Date(cita.ends_at)
      form.professionalId = cita.professional_id
      form.patientId = cita.patient_id || ''
      form.date = ymd(start)
      form.time = start.toTimeString().slice(0, 5)
      form.duracion = Math.round((end.getTime() - start.getTime()) / 60000)
      form.motivo = cita.reason || ''
      form.sala = cita.room || ''
      form.esTele = cita.is_telemedicine
      form.notas = cita.notes || ''
      form.prevision = cita.prevision || ''
    } else {
      // Igual a `_preProf`/`_preSlot` de index.html:3065-3066.
      const { professionals } = useProfesionales()
      const { filterProf } = useAgenda()
      const preProf = pre.professionalId || filterProf.value || professionals.value[0]?.id || ''
      const preSlot = professionals.value.find((p) => p.id === preProf)?.slot_minutes || 15
      form.professionalId = preProf
      form.patientId = pre.patientId || ''
      form.date = pre.date || ymd(new Date())
      form.time = pre.time || '09:00'
      form.duracion = preSlot
      form.motivo = ''
      form.sala = ''
      form.esTele = false
      form.notas = ''
      form.prevision = ''
    }
    abierta.value = true
  }

  function cerrar(): void {
    abierta.value = false
  }

  /** Igual a `repetirCita()` — abre "Nueva cita" con el mismo profesional/paciente, hoy a la misma hora. */
  function repetir(cita: Cita): void {
    abrir(null, {
      professionalId: cita.professional_id,
      patientId: cita.patient_id || undefined,
      date: ymd(new Date()),
      time: new Date(cita.starts_at).toTimeString().slice(0, 5),
    })
  }

  async function guardar(crearPacienteInline: (datos: { name: string; document: string; documentType?: string; phone: string }) => Promise<{ id: string }>): Promise<boolean> {
    error.value = null
    if (!form.professionalId) {
      error.value = 'Elegí un profesional.'
      return false
    }
    if (!form.date || !form.time) {
      error.value = 'Poné fecha y hora.'
      return false
    }
    guardando.value = true
    let patientId: string | null = form.patientId || null
    if (form.nuevoPacienteAbierto && form.nuevoPacienteNombre.trim()) {
      try {
        const p = await crearPacienteInline({
          name: form.nuevoPacienteNombre,
          document: form.nuevoPacienteDoc,
          documentType: form.nuevoPacienteDocTipo,
          phone: form.nuevoPacienteTelefono,
        })
        patientId = p.id
      } catch (e) {
        guardando.value = false
        error.value = 'No se pudo crear el paciente: ' + (e instanceof Error ? e.message : '')
        return false
      }
    }

    const starts_at = toISO(form.date, form.time)
    const ends_at = new Date(new Date(starts_at).getTime() + form.duracion * 60000).toISOString()
    // Con previsión, la cita guarda la tarifa que corresponde (la misma regla que en la app).
    let conPrevision: { prevision: string | null; tarifa: number | null; tarifa_moneda: string | null } | Record<string, never> = {}
    if (form.prevision) {
      const t = await api.tarifaConsulta(form.professionalId, form.prevision)
      conPrevision = { prevision: form.prevision, tarifa: t?.precio ?? null, tarifa_moneda: t?.precio != null ? t.moneda : null }
    } else if (citaActual.value?.prevision) {
      conPrevision = { prevision: null, tarifa: null, tarifa_moneda: null }
    }
    const payload = {
      ...conPrevision,
      professional_id: form.professionalId,
      patient_id: patientId,
      starts_at,
      ends_at,
      reason: form.motivo.trim() || null,
      room: form.sala.trim() || null,
      notes: form.notas.trim() || null,
      is_telemedicine: form.esTele,
    }

    const esNueva = !citaActual.value
    const enviar = (p: typeof payload & { sobrecupo?: boolean; sobrecupo_motivo?: string | null }) =>
      citaActual.value ? api.guardarCita(citaActual.value.id, p) : api.crearCita(p)
    try {
      try {
        await enviar(payload)
      } catch (e) {
        // La base no deja dos citas en el mismo horario del mismo profesional, salvo como sobrecupo.
        if (!(e instanceof api.HorarioOcupadoError) || citaActual.value?.sobrecupo) throw e
        if (!confirm('Ese horario ya está ocupado para este profesional.\n\n¿Agendarla igual como sobrecupo?')) throw e
        await enviar({ ...payload, sobrecupo: true, sobrecupo_motivo: 'Agendada como sobrecupo desde la agenda' })
      }
    } catch (e) {
      guardando.value = false
      error.value = e instanceof Error ? e.message : 'No se pudo guardar'
      return false
    }
    guardando.value = false
    abierta.value = false
    // Fire-and-forget: nunca debe frenar ni demorar el guardado real de la cita.
    if (esNueva && patientId) void encolarCitaAgendada(patientId, form.professionalId, starts_at)
    const { cargarCitas } = useAgenda()
    await cargarCitas()
    return true
  }

  async function eliminar(): Promise<boolean> {
    if (!citaActual.value) return false
    if (!confirm('¿Eliminar esta cita? No se puede deshacer.')) return false
    try {
      await api.eliminarCita(citaActual.value.id)
    } catch {
      error.value = 'No se pudo eliminar'
      return false
    }
    abierta.value = false
    const { cargarCitas } = useAgenda()
    await cargarCitas()
    return true
  }

  /**
   * Igual a `cambiarEstado()` de index.html:3185-3198. Al confirmar un
   * cambio de estado (incluida la anulación con motivo obligatorio) el
   * modal se cierra — igual que el original, que no se queda mostrando la
   * cita ya actualizada.
   */
  async function cambiarEstado(estado: EstadoCita): Promise<EstadoCita | null> {
    if (!citaActual.value) return null
    error.value = null
    let motivo: string | null = null
    if (estado === 'anulada') {
      motivo = prompt('¿Por qué se anula la cita?\n\nQueda registrado y el paciente puede pedirlo.')
      if (motivo === null) return null
      if (!motivo.trim()) {
        error.value = 'Hay que decir por qué.'
        return null
      }
    }
    const r = await api.cambiarEstadoRpc(citaActual.value.id, estado, motivo)
    if (r.ok === false) {
      error.value = r.error || 'No se pudo'
      return null
    }
    abierta.value = false
    const { cargarCitas } = useAgenda()
    await cargarCitas()
    return estado
  }

  return { abierta, citaActual, form, guardando, error, DURATIONS, abrir, cerrar, repetir, guardar, eliminar, cambiarEstado }
}
