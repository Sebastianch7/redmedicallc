import { reactive, ref } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { cargarConsentimientoDatos, registrarConsentimientoPaciente } from '../api'
import type { ConsentimientoDatos } from '../types'

const estado = ref<ConsentimientoDatos | null>(null)
const cargando = ref(false)
const modalAbierto = ref(false)
const patientIdActivo = ref<string | null>(null)
const form = reactive({ alcance: 'historia_y_examenes', medio: 'papel_firmado', version: '', fecha: '', firmante: '', parentesco: '', documento: '' })
const guardando = ref(false)

/**
 * Consentimiento de tratamiento de datos, dentro de la ficha del paciente
 * — igual a `pintarConsentDatos()`/`consDatosAbrir()`/`consDatosGuardar()`
 * de index.html:4723-4800. Distinto del consentimiento de un procedimiento
 * (ese se imprime aparte) y distinto del consentimiento del portal
 * (T4.adm.5, `usePortalAccesos`) — este es el permiso general para tratar
 * los datos del paciente en esta institución.
 */
export function useConsentimientoDatosPaciente() {
  const { toast } = useNotify()

  async function cargar(patientId: string): Promise<void> {
    cargando.value = true
    try {
      estado.value = await cargarConsentimientoDatos(patientId)
    } finally {
      cargando.value = false
    }
  }

  /** Igual a `consDatosAbrir()` de index.html:4750-4782. */
  function abrirModal(patientId: string, nombrePaciente: string): void {
    patientIdActivo.value = patientId
    form.alcance = 'historia_y_examenes'
    form.medio = 'papel_firmado'
    form.version = ''
    form.fecha = new Date().toISOString().slice(0, 10)
    form.firmante = nombrePaciente
    form.parentesco = ''
    form.documento = ''
    modalAbierto.value = true
  }

  function cerrarModal(): void {
    modalAbierto.value = false
  }

  /** Igual a `consDatosGuardar()` de index.html:4785-4800. */
  async function guardar(): Promise<void> {
    if (!patientIdActivo.value) return
    if (!form.version.trim() || !form.fecha || !form.firmante.trim()) {
      toast('Faltan la versión, la fecha y quién firmó.', 'err')
      return
    }
    guardando.value = true
    const r = await registrarConsentimientoPaciente({
      patientId: patientIdActivo.value,
      version: form.version.trim(),
      fecha: form.fecha,
      medio: form.medio,
      firmante: form.firmante.trim(),
      alcance: form.alcance,
      parentesco: form.parentesco.trim() || null,
      documento: form.documento.trim() || null,
    })
    guardando.value = false
    if (!r.ok) {
      toast(r.error || 'No se pudo guardar', 'err')
      return
    }
    cerrarModal()
    toast(r.enlazadoAlPortal ? 'Consentimiento registrado. También habilita su acceso por la app.' : 'Consentimiento registrado.', 'ok')
    await cargar(patientIdActivo.value)
  }

  return { estado, cargando, modalAbierto, form, guardando, cargar, abrirModal, cerrarModal, guardar }
}
