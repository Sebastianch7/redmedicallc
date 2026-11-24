import { ref } from 'vue'
import { useEstadoStaff } from '../../../core/estado'
import { titleCase } from '../../../core/titleCase'
import { encolarWhatsapp, waPhone, whatsappActivo } from '../../../core/whatsapp'
import { usePacientes } from '../../pacientes/composables/usePacientes'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'
import * as api from '../api'
import type { Cita } from '../types'

/**
 * Igual a `recordarCita()` de index.html:4506-4564: recordarle la cita al
 * paciente por los tres canales. El aviso en la app es el único que
 * controlamos de verdad — no depende de que el teléfono esté bien cargado
 * ni de que el correo no caiga en spam, y deja constancia (queda en
 * `avisos_paciente`). WhatsApp y correo solo abren la aplicación
 * correspondiente para que el usuario lo mande él mismo — no son envíos
 * automáticos.
 */
const abierta = ref(false)
const cita = ref<Cita | null>(null)
const texto = ref('')
const enviando = ref(false)
const telefono = ref<string | null>(null)
const email = ref<string | null>(null)
/** ¿La organización tiene WhatsApp automático activo (`whatsapp_config`)? Ver `PLAN_WHATSAPP_META.md`. */
const automaticoDisponible = ref(false)
const variablesPlantilla = ref<{ nombre: string; clinica: string; fecha: string; hora: string; profesional: string }>({
  nombre: '',
  clinica: '',
  fecha: '',
  hora: '',
  profesional: '',
})

export function useRecordarCita() {
  function abrir(c: Cita): void {
    const { pacientes } = usePacientes()
    const { professionals } = useProfesionales()
    const { org } = useEstadoStaff()
    const p = pacientes.value.find((x) => x.id === c.patient_id)
    const prof = professionals.value.find((x) => x.id === c.professional_id)
    const cuando = new Date(c.starts_at)
    const dia = cuando.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
    const hora = cuando.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
    const clinica = org.value?.name || 'la clínica'

    const base =
      `Hola ${titleCase(p?.name || '')}, le recordamos su cita en ${clinica}: ` +
      `${dia} a las ${hora}${prof ? ' con ' + prof.name : ''}.` +
      (c.is_telemedicine ? ' Es por videollamada: entre desde su portal de paciente.' : ' Le pedimos llegar 10 minutos antes.')

    cita.value = c
    telefono.value = p?.phone || null
    email.value = p?.email || null
    texto.value = base
    variablesPlantilla.value = { nombre: titleCase(p?.name || ''), clinica, fecha: dia, hora, profesional: prof?.name || 'su profesional' }
    automaticoDisponible.value = false
    // la lista de pacientes es de esta sesión: el teléfono se relee de la base por si cambió
    if (c.patient_id)
      void usePacientes()
        .refrescarPaciente(c.patient_id)
        .then((fresco) => {
        if (fresco && cita.value?.id === c.id) {
          telefono.value = fresco.phone || null
          email.value = fresco.email || null
        }
      })
    void whatsappActivo().then((activo) => {
      automaticoDisponible.value = activo
    })
    abierta.value = true
  }

  function cerrar(): void {
    abierta.value = false
  }

  async function avisarEnApp(): Promise<boolean> {
    if (!cita.value?.patient_id) return false
    if (!texto.value.trim()) return false
    enviando.value = true
    try {
      await api.enviarAvisoRecordatorio(cita.value.patient_id, cita.value.id, texto.value.trim())
    } catch {
      enviando.value = false
      return false
    }
    enviando.value = false
    abierta.value = false
    return true
  }

  function abrirWhatsapp(): boolean {
    const ph = waPhone(telefono.value)
    if (!ph) return false
    window.open('https://wa.me/' + ph + '?text=' + encodeURIComponent(texto.value), '_blank', 'noopener')
    return true
  }

  /** Encola el recordatorio como WhatsApp automático (plantilla `recordatorio_cita`) en vez de abrir `wa.me` a mano. */
  async function enviarWhatsappAutomatico(): Promise<boolean> {
    if (!cita.value?.patient_id) return false
    enviando.value = true
    await encolarWhatsapp({
      patientId: cita.value.patient_id,
      plantilla: 'recordatorio_cita',
      variables: variablesPlantilla.value,
      telefono: telefono.value,
    })
    enviando.value = false
    abierta.value = false
    return true
  }

  function abrirCorreo(): void {
    const clinica = useEstadoStaff().org.value?.name || 'la clínica'
    window.location.href =
      'mailto:' + encodeURIComponent(email.value || '') + '?subject=' + encodeURIComponent('Recordatorio de su cita en ' + clinica) + '&body=' + encodeURIComponent(texto.value)
  }

  return { abierta, cita, texto, enviando, telefono, email, automaticoDisponible, abrir, cerrar, avisarEnApp, abrirWhatsapp, abrirCorreo, enviarWhatsappAutomatico }
}
