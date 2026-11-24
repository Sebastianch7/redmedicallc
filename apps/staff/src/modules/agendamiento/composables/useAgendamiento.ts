import { reactive, ref } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { STATUS } from '../../agenda/constants'
import * as api from '../api'
import { auditLogger } from '../../../core/audit'
import { usePacientes } from '../../pacientes/composables/usePacientes'
import { ymd } from '../../agenda/fechaCalendario'
import { tipoDocumentoPorDefecto } from '../../../core/pais'
import type { EstadoCita } from '../../agenda/types'
import type { CitaRecepDia, PacienteBusqueda, ServicioIngreso } from '../types'

/**
 * "Recepción — el día de hoy" — igual a `cargarRecepHoy()`/`recepEstado()` de
 * index.html:6150-6251. Es la pantalla donde vive la secretaria: antes había
 * que ir a la agenda a buscar la cita para marcar que el paciente llegó,
 * acá está la lista del día y se marca de un clic.
 */
const recepHoy = ref<CitaRecepDia[]>([])
const cargandoRecep = ref(false)

/** Igual a los campos `ag-*` de index.html:1510-1566 (registro inline + 3 ramas de servicio). */
export interface FormNuevoPaciente {
  name: string
  document: string
  documentType: string
  phone: string
  email: string
  birthdate: string
  address: string
  servicio: ServicioIngreso
  profId: string
  reason: string
  date: string
  time: string
  erReason: string
  hospProfId: string
  insurance: string
  hospReason: string
  room: string
  respName: string
  respDoc: string
  respPhone: string
  respRelation: string
}

function formNuevoVacio(): FormNuevoPaciente {
  return {
    name: '',
    document: '',
    documentType: tipoDocumentoPorDefecto(),
    phone: '',
    email: '',
    birthdate: '',
    address: '',
    servicio: 'consulta',
    profId: '',
    reason: '',
    date: ymd(new Date()),
    time: '',
    erReason: '',
    hospProfId: '',
    insurance: '',
    hospReason: '',
    room: '',
    respName: '',
    respDoc: '',
    respPhone: '',
    respRelation: '',
  }
}

const formNuevo = reactive<FormNuevoPaciente>(formNuevoVacio())
const errorNuevo = ref<string | null>(null)
const guardandoNuevo = ref(false)

/** Búsqueda de un paciente ya existente — igual a `agSearch()` de index.html:6253-6268. */
const q = ref('')
const resultados = ref<PacienteBusqueda[]>([])
const buscando = ref(false)
let temporizadorBusqueda: ReturnType<typeof setTimeout> | null = null

/** Modal "Ingresar paciente a un servicio" para un paciente ya encontrado — igual a `agAgendar()`/`agIngresarExistente()` de index.html:6271-6387. */
export interface FormServicioExistente {
  servicio: ServicioIngreso
  profId: string
  reason: string
  date: string
  time: string
  erReason: string
  hospProfId: string
  insurance: string
  hospReason: string
  room: string
  respName: string
  respDoc: string
  respPhone: string
  respRelation: string
}
const modalExistenteAbierto = ref(false)
const pacienteExistente = ref<PacienteBusqueda | null>(null)
const formExistente = reactive<FormServicioExistente>({
  servicio: 'consulta',
  profId: '',
  reason: '',
  date: ymd(new Date()),
  time: '',
  erReason: '',
  hospProfId: '',
  insurance: '',
  hospReason: '',
  room: '',
  respName: '',
  respDoc: '',
  respPhone: '',
  respRelation: '',
})
const errorExistente = ref<string | null>(null)
const guardandoExistente = ref(false)

/** Igual a `window._agSolicitud` de index.html:6272 — si el ingreso viene de una solicitud del paciente, se resuelve sola al agendar (T4.agendamiento.4). */
export interface PrellenarIngreso {
  profId?: string | null
  motivo?: string
  solId?: string | null
  /** Igual a `if(typeof loadControlMedico==='function')...` de index.html:6366 — refresca la lista de Control médico si sigue abierta. */
  onResuelto?: () => void
}
const solicitudActiva = ref<{ id: string; onResuelto?: () => void } | null>(null)

export function useAgendamiento() {
  async function cargarRecepHoy(): Promise<void> {
    cargandoRecep.value = true
    try {
      recepHoy.value = await api.cargarRecepHoy()
    } catch {
      recepHoy.value = []
    } finally {
      cargandoRecep.value = false
    }
  }

  /** Igual a `recepEstado()` de index.html:6238-6250. */
  async function recepEstado(id: string, estado: EstadoCita): Promise<void> {
    const { toast } = useNotify()
    let motivo: string | null = null
    if (estado === 'anulada') {
      motivo = prompt('¿Por qué se anula la cita?\n\nQueda registrado.')
      if (motivo === null) return
      if (!motivo.trim()) {
        toast('Hay que decir por qué.', 'err')
        return
      }
    }
    const r = await api.cambiarEstadoRecepcion(id, estado, motivo)
    if (r.ok === false) {
      toast(r.error || 'No se pudo', 'err')
      return
    }
    toast(STATUS[estado]?.label || 'Listo', 'ok')
    await cargarRecepHoy()
  }

  function buscarConDemora(): void {
    if (temporizadorBusqueda) clearTimeout(temporizadorBusqueda)
    temporizadorBusqueda = setTimeout(async () => {
      if (!q.value.trim()) {
        resultados.value = []
        return
      }
      buscando.value = true
      try {
        resultados.value = await api.buscarPacientes(q.value)
      } catch {
        resultados.value = []
      } finally {
        buscando.value = false
      }
    }, 250)
  }

  /** Igual a `agAgendar()` de index.html:6271-6287, con el prellenado por solicitud de T4.agendamiento.4 (`prellenar.profId`/`.motivo`, index.html:6331-6333). */
  function abrirIngresoExistente(p: PacienteBusqueda, prellenar?: PrellenarIngreso): void {
    pacienteExistente.value = p
    formExistente.servicio = 'consulta'
    formExistente.profId = prellenar?.profId || ''
    formExistente.reason = prellenar?.motivo || ''
    formExistente.date = ymd(new Date())
    formExistente.time = ''
    formExistente.erReason = ''
    formExistente.hospProfId = ''
    formExistente.insurance = ''
    formExistente.hospReason = ''
    formExistente.room = ''
    formExistente.respName = ''
    formExistente.respDoc = ''
    formExistente.respPhone = ''
    formExistente.respRelation = ''
    errorExistente.value = null
    solicitudActiva.value = prellenar?.solId ? { id: prellenar.solId, onResuelto: prellenar.onResuelto } : null
    modalExistenteAbierto.value = true
  }

  function cerrarIngresoExistente(): void {
    modalExistenteAbierto.value = false
  }

  /** Igual a `agIngresarExistente()` de index.html:6347-6386. */
  async function ingresarExistente(slotMinutes: number): Promise<boolean> {
    if (!pacienteExistente.value) return false
    errorExistente.value = null
    const id = pacienteExistente.value.id
    const f = formExistente
    guardandoExistente.value = true
    try {
      if (f.servicio === 'consulta') {
        if (!f.profId || !f.date || !f.time) {
          errorExistente.value = 'Para consulta: elegí médico, fecha y hora.'
          return false
        }
        await api.crearConsulta(id, { profId: f.profId, reason: f.reason, date: f.date, time: f.time, slotMinutes })
        // Igual a index.html:6358-6367: si la cita salió de una solicitud del portal, se cierra sola (no bloquea el flujo si falla).
        if (solicitudActiva.value) {
          const sol = solicitudActiva.value
          try {
            await api.resolverSolicitudAgendada(sol.id, id)
          } catch {
            /* igual al `catch(e){}` del original */
          }
          solicitudActiva.value = null
          sol.onResuelto?.()
        }
      } else if (f.servicio === 'urgencia') {
        await api.crearUrgencia(id, f.erReason)
      } else {
        if (!f.hospProfId) {
          errorExistente.value = 'Para hospitalización: elegí el médico tratante.'
          return false
        }
        if (!f.respName.trim() || !f.respPhone.trim()) {
          errorExistente.value = 'Cargá el nombre y teléfono del familiar responsable.'
          return false
        }
        await api.crearHospitalizacion(id, {
          profId: f.hospProfId,
          insurance: f.insurance,
          reason: f.hospReason,
          room: f.room,
          respName: f.respName,
          respDoc: f.respDoc,
          respPhone: f.respPhone,
          respRelation: f.respRelation,
        })
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'No se pudo procesar'
      errorExistente.value = f.servicio === 'consulta' ? 'No se pudo agendar: ' + msg : f.servicio === 'urgencia' ? 'No se pudo enviar a urgencias: ' + msg : 'No se pudo hospitalizar: ' + msg
      return false
    } finally {
      guardandoExistente.value = false
    }
    modalExistenteAbierto.value = false
    return true
  }

  /** Igual a `agendarNuevo()` de index.html:6389-6446: crea el paciente y, según el servicio, lo agenda/envía/hospitaliza. */
  async function registrarNuevo(slotMinutes: number): Promise<{ ok: boolean; mensaje: string }> {
    errorNuevo.value = null
    const name = formNuevo.name.trim()
    if (!name) {
      errorNuevo.value = 'Poné al menos el nombre del paciente'
      return { ok: false, mensaje: errorNuevo.value }
    }

    const { crearPacienteCompleto } = usePacientes()
    guardandoNuevo.value = true
    let patientId: string
    try {
      const p = await crearPacienteCompleto({
        name,
        document: formNuevo.document,
        documentType: formNuevo.documentType,
        phone: formNuevo.phone,
        email: formNuevo.email,
        birthdate: formNuevo.birthdate,
        address: formNuevo.address,
      })
      patientId = p.id
    } catch (e) {
      guardandoNuevo.value = false
      errorNuevo.value = 'No se pudo crear el paciente: ' + (e instanceof Error ? e.message : '')
      return { ok: false, mensaje: errorNuevo.value }
    }

    const f = formNuevo
    try {
      if (f.servicio === 'consulta') {
        if (!f.profId || !f.date || !f.time) {
          errorNuevo.value = 'Para consulta: elegí médico, fecha y hora.'
          return { ok: false, mensaje: errorNuevo.value }
        }
        await api.crearConsulta(patientId, { profId: f.profId, reason: f.reason, date: f.date, time: f.time, slotMinutes })
        await auditLogger.recordAudit('agendar_cita', 'appointment', '', patientId, 'Agendó a ' + name + ' (recepción)')
        limpiarCamposServicio(['reason', 'date', 'time'])
        return { ok: true, mensaje: '✓ Paciente registrado y asignado al médico' }
      }
      if (f.servicio === 'urgencia') {
        await api.crearUrgencia(patientId, f.erReason)
        await auditLogger.recordAudit('ingreso_urgencia', 'er_visit', '', patientId, 'Ingresó a urgencias: ' + name)
        limpiarCamposServicio(['erReason'])
        return { ok: true, mensaje: 'Paciente enviado a Urgencias' }
      }
      if (!f.hospProfId) {
        errorNuevo.value = 'Para hospitalización: elegí el médico tratante.'
        return { ok: false, mensaje: errorNuevo.value }
      }
      if (!f.respName.trim() || !f.respPhone.trim()) {
        errorNuevo.value = 'Para hospitalización: cargá el nombre y teléfono del familiar responsable.'
        return { ok: false, mensaje: errorNuevo.value }
      }
      await api.crearHospitalizacion(patientId, {
        profId: f.hospProfId,
        insurance: f.insurance,
        reason: f.hospReason,
        room: f.room,
        respName: f.respName,
        respDoc: f.respDoc,
        respPhone: f.respPhone,
        respRelation: f.respRelation,
      })
      await auditLogger.recordAudit('ingreso_hospital', 'admission', '', patientId, 'Hospitalizó a ' + name)
      limpiarCamposServicio(['insurance', 'hospReason', 'room', 'respName', 'respDoc', 'respPhone', 'respRelation'])
      return { ok: true, mensaje: 'Paciente hospitalizado' }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'No se pudo procesar'
      errorNuevo.value = f.servicio === 'consulta' ? 'Paciente creado, pero no se pudo agendar: ' + msg : f.servicio === 'urgencia' ? 'Paciente creado, pero no se pudo registrar en urgencias: ' + msg : 'Paciente creado, pero no se pudo hospitalizar: ' + msg
      return { ok: false, mensaje: errorNuevo.value }
    } finally {
      guardandoNuevo.value = false
    }
  }

  /** Limpia el paciente + los campos propios del servicio que se acaba de enviar — igual a los `clearForm(baseIds.concat([...]))` de `agendarNuevo()`. El `servicio` elegido no se resetea: sigue igual para la próxima carga. */
  function limpiarCamposServicio(campos: Array<keyof FormNuevoPaciente>): void {
    formNuevo.name = ''
    formNuevo.document = ''
    formNuevo.phone = ''
    formNuevo.email = ''
    formNuevo.birthdate = ''
    formNuevo.address = ''
    const vacio = formNuevoVacio()
    for (const c of campos) (formNuevo as Record<string, string>)[c] = vacio[c]
    if (campos.includes('date')) formNuevo.date = ymd(new Date())
  }

  return {
    recepHoy,
    cargandoRecep,
    cargarRecepHoy,
    recepEstado,
    formNuevo,
    errorNuevo,
    guardandoNuevo,
    registrarNuevo,
    q,
    resultados,
    buscando,
    buscarConDemora,
    modalExistenteAbierto,
    pacienteExistente,
    formExistente,
    errorExistente,
    guardandoExistente,
    abrirIngresoExistente,
    cerrarIngresoExistente,
    ingresarExistente,
  }
}
