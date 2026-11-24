import { computed, ref } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { useEstadoStaff } from '../../../core/estado'
import { useModuloShell } from '../../../core/moduloShell'
import { can, tienePermiso } from '../../../core/roleAccess'
import { auditLogger } from '../../../core/audit'
import { useAgendamiento } from '../../agendamiento/composables/useAgendamiento'
import { agruparConversaciones, contarConversacionesNoLeidas, contarSolicitudesPendientes, textoAvisoMensaje } from '../helpers'
import { titleCase } from '../../../core/titleCase'
import { MOTIVO_AGENDAR } from '../constants'
import { buscarPacienteParaAgendar, cambiarEstadoSolicitud, nombrePaciente, cargarAntecedentesControl, cargarControl, cerrarControlExamen, contarMensajesNoLeidos, enviarRespuesta, marcarMensajesLeidos, obtenerPacientesDelMedico } from '../api'
import type { AntecedentesControl, ControlTab, EstadoSolicitud, PatientMessageRaw, PatientRequestRaw } from '../types'

const tabActiva = ref<ControlTab>('msg')
const msgs = ref<PatientMessageRaw[]>([])
const sols = ref<PatientRequestRaw[]>([])
const ctrls = ref<Array<{ id: string; patient_id: string; estado: string; professional_id?: string | null }>>([])
const cargando = ref(false)
const badge = ref(0)

const detalleAbierto = ref(false)
const pacienteActivo = ref<string | null>(null)
const antecedentes = ref<AntecedentesControl | null>(null)
const cargandoAntecedentes = ref(false)

/**
 * "Control médico" — igual a `loadControlMedico()`/`ctrlTab()`/
 * `renderControlList()`/`openConversacion()`/`renderCtrlChat()`/
 * `responderControl()`/`cerrarControlMedico()` de index.html:5895-6128
 * (T4.control.1/T4.control.3). El acotado por paciente atendido
 * (T4.control.2) vive en `obtenerPacientesDelMedico()` — se recalcula en
 * cada `cargar()`, nunca en el cliente sobre datos ya filtrados por rol.
 */
export function useControl() {
  const { myProfId } = useEstadoStaff()
  const { toast } = useNotify()
  const { abrirIngresoExistente } = useAgendamiento()

  const conversaciones = computed(() => agruparConversaciones(msgs.value))
  const noLeidosCount = computed(() => contarConversacionesNoLeidas(msgs.value))
  const pendientesCount = computed(() => contarSolicitudesPendientes(sols.value))
  const puedeGestionarSolicitudes = computed(() => tienePermiso('control_todos'))

  /** Solo muestra "Cargando…" la primera vez: las recargas por un mensaje en vivo no vacían la lista (antes parpadeaba). */
  async function cargar(): Promise<void> {
    cargando.value = !msgs.value.length && !sols.value.length
    try {
      const scope = await obtenerPacientesDelMedico(myProfId.value)
      const r = await cargarControl(scope)
      msgs.value = r.msgs
      sols.value = r.sols
      ctrls.value = r.ctrls
    } finally {
      cargando.value = false
    }
  }

  /** Igual a `refreshControlBadge()` de index.html:5895-5902. */
  async function refrescarBadge(): Promise<void> {
    const scope = await obtenerPacientesDelMedico(myProfId.value)
    badge.value = await contarMensajesNoLeidos(scope)
  }

  function cambiarTab(t: ControlTab): void {
    tabActiva.value = t
  }

  /** Igual a `ctrlAbiertoDe()` de index.html:6020-6022 — un paciente puede tener varios `control_examenes` (cerrados y a lo sumo uno abierto); hay que buscarlo, no asumir que el más reciente de la lista es el que importa. */
  /**
   * El control abierto que importa es el de ESTE médico: si el paciente tiene un control abierto con otro, acá no
   * cuenta (antes contaba, y el médico veía "Control abierto" con un paciente que no podía contestarle).
   * Quien no tiene ficha de profesional (dirección, secretaría) ve cualquiera.
   */
  function controlAbiertoDe(pid: string): { id: string; patient_id: string; estado: string } | null {
    return ctrls.value.find((c) => c.patient_id === pid && c.estado === 'abierto' && (!myProfId.value || c.professional_id === myProfId.value)) || null
  }

  function mensajesDe(pid: string): PatientMessageRaw[] {
    return msgs.value
      .filter((m) => m.patient_id === pid)
      .slice()
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
  }

  function alcanceDe(pid: string): string | null {
    return mensajesDe(pid).find((m) => m.alcance)?.alcance || null
  }

  /** Igual al banner de `renderCtrlChat()`, index.html:6032-6049. */
  function bandaDe(pid: string): 'abierta' | 'consulta' | 'cerrado' | null {
    if (controlAbiertoDe(pid)) return 'abierta'
    if (alcanceDe(pid) === 'consulta') return 'consulta'
    if (mensajesDe(pid).length) return 'cerrado'
    return null
  }

  /**
   * El médico siempre puede escribirle a un paciente de su lista (ya está acotada a los que atendió): con el control
   * cerrado, su mensaje habilita al paciente a responder 7 días (`chat_permiso` en la base).
   */
  function puedeResponder(pid: string): boolean {
    return !!pid
  }

  /** Igual a `openConversacion()` de index.html:6004-6014. */
  async function abrirConversacion(pid: string): Promise<void> {
    pacienteActivo.value = pid
    detalleAbierto.value = true
    void auditLogger.recordReadAudit('ver_chat_y_antecedentes', 'patient', pid, pid, 'Abrió el chat con antecedentes del paciente')
    await marcarMensajesLeidos(pid)
    msgs.value.forEach((m) => {
      if (m.patient_id === pid && m.sender === 'paciente') m.read = true
    })
    await refrescarBadge()
    cargandoAntecedentes.value = true
    try {
      antecedentes.value = await cargarAntecedentesControl(pid)
    } finally {
      cargandoAntecedentes.value = false
    }
  }

  function cerrarConversacion(): void {
    detalleAbierto.value = false
    pacienteActivo.value = null
    antecedentes.value = null
  }

  /** Igual a `responderControl()` de index.html:6078-6095 (optimista: se agrega antes de confirmar el insert). */
  async function responder(texto: string): Promise<void> {
    const pid = pacienteActivo.value
    const t = texto.trim()
    if (!t || !pid) return
    msgs.value.push({ id: `optimista-${Date.now()}`, patient_id: pid, sender: 'medico', body: t, read: true, created_at: new Date().toISOString(), alcance: null, professional_id: null, patients: null, exam_results: null })
    const r = await enviarRespuesta(pid, t, myProfId.value)
    if (!r.ok) toast(r.error || 'No se pudo enviar', 'err')
  }

  /** Igual a `cerrarControlMedico()` de index.html:6068-6076. */
  async function cerrarControl(pid: string): Promise<void> {
    const ctrl = controlAbiertoDe(pid)
    if (!ctrl) return
    if (!confirm('¿Cerrar este control? El paciente no va a poder seguir escribiendo en esta conversación.')) return
    const r = await cerrarControlExamen(ctrl.id)
    if (!r.ok) {
      toast(r.error || 'No se pudo cerrar', 'err')
      return
    }
    const c = ctrls.value.find((x) => x.id === ctrl.id)
    if (c) c.estado = 'cerrado'
    toast('Control cerrado', 'ok')
  }

  /**
   * Mensaje de un paciente que llega en vivo (canal de la clínica, `App.vue`).
   * Si no es paciente de este médico solo cuenta en la campanita de la clínica;
   * si tiene esa conversación abierta, aparece ahí y queda leído (sin aviso);
   * si no, avisa con nombre y comienzo del mensaje, el tiempo suficiente para leerlo.
   */
  async function alLlegarMensaje(m: { patient_id?: string | null; body?: string | null }, enControl: boolean): Promise<void> {
    const pid = m.patient_id
    if (!pid) return
    const scope = await obtenerPacientesDelMedico(myProfId.value)
    await refrescarBadge()
    if (scope !== null && !scope.includes(pid)) return
    if (enControl) await cargar()
    if (enControl && detalleAbierto.value && pacienteActivo.value === pid) {
      await marcarMensajesLeidos(pid)
      msgs.value.forEach((x) => {
        if (x.patient_id === pid && x.sender === 'paciente') x.read = true
      })
      await refrescarBadge()
      return
    }
    const nombre = await nombrePaciente(pid)
    toast(textoAvisoMensaje(nombre ? titleCase(nombre) : null, m.body), 'info', 8000, {
      texto: 'Abrir',
      alHacer: () => {
        useModuloShell().mostrarModulo('control')
        void cargar().then(() => abrirConversacion(pid))
      },
    })
  }

  /** Igual a `setSolStatus()` de index.html:5991-6001. */
  async function cambiarEstado(sol: PatientRequestRaw, status: EstadoSolicitud): Promise<void> {
    await cambiarEstadoSolicitud(sol, status)
    sol.status = status
    toast(sol.kind === 'historial' && status === 'resuelto' ? '✓ Acceso al historial habilitado para el paciente' : 'Solicitud actualizada', 'ok')
  }

  /** Igual a `agendarControl()` de index.html:5979-5989, con el prellenado y la auto-resolución de T4.agendamiento.4. */
  async function agendarDesdeSolicitud(sol: PatientRequestRaw): Promise<void> {
    if (!sol.patient_id) return
    if (!can('agendamiento')) {
      toast('No tenés permiso para agendar', 'err')
      return
    }
    const p = await buscarPacienteParaAgendar(sol.patient_id)
    if (!p) {
      toast('No se encontró el paciente', 'err')
      return
    }
    const motivo = MOTIVO_AGENDAR[sol.kind] || 'Solicitud del paciente'
    abrirIngresoExistente(p, { profId: sol.professional_id, motivo, solId: sol.id, onResuelto: () => void cargar() })
  }

  return {
    tabActiva,
    msgs,
    sols,
    cargando,
    badge,
    conversaciones,
    noLeidosCount,
    pendientesCount,
    puedeGestionarSolicitudes,
    detalleAbierto,
    pacienteActivo,
    antecedentes,
    cargandoAntecedentes,
    cargar,
    refrescarBadge,
    alLlegarMensaje,
    cambiarTab,
    controlAbiertoDe,
    mensajesDe,
    bandaDe,
    puedeResponder,
    abrirConversacion,
    cerrarConversacion,
    responder,
    cerrarControl,
    cambiarEstado,
    agendarDesdeSolicitud,
  }
}
