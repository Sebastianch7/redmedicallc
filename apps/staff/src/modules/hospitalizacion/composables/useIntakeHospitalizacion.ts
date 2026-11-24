import { ref } from 'vue'
import * as api from '../api'
import { useHospitalizados } from './useHospitalizados'
import { usePacientes } from '../../pacientes/composables/usePacientes'
import { hm } from '@redmedica/date-utils'
import { ymd } from '../../agenda/fechaCalendario'
import { tipoDocumentoPorDefecto } from '../../../core/pais'

/** Igual a `openIngreso()`/`saveIngreso()` de index.html:8147-8198. */
const abierta = ref(false)
const patientId = ref('')
const nuevoAbierto = ref(false)
const nuevoNombre = ref('')
const nuevoDoc = ref('')
const nuevoDocTipo = ref('')
const nuevoTelefono = ref('')
const professionalId = ref('')
const room = ref('')
const bed = ref('')
const reason = ref('')
const diagnosis = ref('')
const fecha = ref(ymd(new Date()))
const hora = ref(hm(new Date()))
const error = ref<string | null>(null)
const guardando = ref(false)

export function useIntakeHospitalizacion() {
  function abrir(): void {
    patientId.value = ''
    nuevoAbierto.value = false
    nuevoNombre.value = ''
    nuevoDoc.value = ''
    nuevoDocTipo.value = tipoDocumentoPorDefecto()
    nuevoTelefono.value = ''
    professionalId.value = ''
    room.value = ''
    bed.value = ''
    reason.value = ''
    diagnosis.value = ''
    const ahora = new Date()
    fecha.value = ymd(ahora)
    hora.value = hm(ahora)
    error.value = null
    abierta.value = true
  }

  function cerrar(): void {
    abierta.value = false
  }

  /** Igual a `saveIngreso()` de index.html:8176-8198. */
  async function guardar(): Promise<boolean> {
    error.value = null
    let id = patientId.value || null
    guardando.value = true
    try {
      if (nuevoAbierto.value && nuevoNombre.value.trim()) {
        const { agregarPaciente } = usePacientes()
        const p = await agregarPaciente({ name: nuevoNombre.value, document: nuevoDoc.value, documentType: nuevoDocTipo.value, phone: nuevoTelefono.value })
        id = p.id
      }
      if (!id) {
        error.value = 'Elegí un paciente o registrá uno nuevo.'
        return false
      }
      await api.crearIngresoHospitalizacion({
        patientId: id,
        professionalId: professionalId.value || null,
        room: room.value,
        bed: bed.value,
        reason: reason.value,
        diagnosis: diagnosis.value,
        fecha: fecha.value,
        hora: hora.value,
      })
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Error al hospitalizar'
      return false
    } finally {
      guardando.value = false
    }
    abierta.value = false
    const { cargar } = useHospitalizados()
    await cargar()
    return true
  }

  return { abierta, patientId, nuevoAbierto, nuevoNombre, nuevoDoc, nuevoDocTipo, nuevoTelefono, professionalId, room, bed, reason, diagnosis, fecha, hora, error, guardando, abrir, cerrar, guardar }
}
