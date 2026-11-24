import { reactive, ref } from 'vue'
import * as api from '../api'
import { ymd } from '../../agenda/fechaCalendario'
import { useEstadoStaff } from '../../../core/estado'
import { imprimirEnPapel } from '../../../core/imprimir'
import { epicrisisHtml } from '../impresionAdmision'
import type { AdmisionFicha, EpicrisisData } from '../types'

export type SubTabEpicrisis = 'medica' | 'enfermeria'

/** Igual al `pane-epicrisis`/`collectEpicrisis()`/`saveEpicrisis()`/`dischargeAdm()`/`reopenAdm()` de index.html:8363-8431 y :8706-8805. */
export interface FormEpicrisis {
  fechaAlta: string
  medicoId: string
  dxEgreso: string
  dxCie: string
  resumen: string
  tratamientos: string
  operacion: '' | 'no' | 'si'
  infeccion: '' | 'no' | 'si'
  indicaciones: string
  pendientes: string
  destino: '' | 'Domicilio' | 'Traslado' | 'Fallecido'
  control: string
  enfResumen: string
  enfEstado: string
  enfCuidados: string
  enfDispositivos: string
  enfEducacion: string
  enfIndicaciones: string
}

function formVacio(): FormEpicrisis {
  return {
    fechaAlta: '',
    medicoId: '',
    dxEgreso: '',
    dxCie: '',
    resumen: '',
    tratamientos: '',
    operacion: '',
    infeccion: '',
    indicaciones: '',
    pendientes: '',
    destino: '',
    control: '',
    enfResumen: '',
    enfEstado: '',
    enfCuidados: '',
    enfDispositivos: '',
    enfEducacion: '',
    enfIndicaciones: '',
  }
}

const form = reactive<FormEpicrisis>(formVacio())
const subTab = ref<SubTabEpicrisis>('medica')
const inicializado = ref(false)

export function useEpicrisis() {
  /**
   * Igual a los valores por defecto que arma `openAdmFicha()` al pintar
   * `pane-epicrisis` (index.html:8370-8426), con el `mid` que en el original
   * calculaba por separado `loadEpicrisisExtras()` — acá directo, ya está en
   * `a.epicrisis_data`/`a.professional_id`, no hace falta re-pedirlo.
   */
  function inicializar(a: AdmisionFicha): void {
    const ed = a.epicrisis_data || {}
    subTab.value = 'medica'
    form.fechaAlta = a.discharged_at ? ymd(new Date(a.discharged_at)) : ed.fecha_alta || ''
    form.medicoId = ed.medico_id || a.professional_id || ''
    form.dxEgreso = ed.dx_egreso || ''
    form.dxCie = ed.dx_cie || ''
    form.resumen = ed.resumen || a.epicrisis || ''
    form.tratamientos = ed.tratamientos || ''
    form.operacion = ed.operacion || ''
    form.infeccion = ed.infeccion || ''
    form.indicaciones = ed.indicaciones || ''
    form.pendientes = ed.pendientes || ''
    form.destino = ed.destino || ''
    form.control = ed.control || ''
    form.enfResumen = ed.enf_resumen || ''
    form.enfEstado = ed.enf_estado || ''
    form.enfCuidados = ed.enf_cuidados || ''
    form.enfDispositivos = ed.enf_dispositivos || ''
    form.enfEducacion = ed.enf_educacion || ''
    form.enfIndicaciones = ed.enf_indicaciones || ''
    inicializado.value = true
  }

  /** Igual a `collectEpicrisis()` de index.html:8706-8721. */
  function recolectar(): EpicrisisData {
    return {
      dx_egreso: form.dxEgreso.trim() || null,
      resumen: form.resumen.trim() || null,
      tratamientos: form.tratamientos.trim() || null,
      operacion: form.operacion || null,
      infeccion: form.infeccion || null,
      indicaciones: form.indicaciones.trim() || null,
      pendientes: form.pendientes.trim() || null,
      destino: form.destino || null,
      control: form.control.trim() || null,
      fecha_alta: form.fechaAlta || null,
      medico_id: form.medicoId || null,
      dx_cie: form.dxCie.trim() || null,
      enf_resumen: form.enfResumen.trim() || null,
      enf_estado: form.enfEstado.trim() || null,
      enf_cuidados: form.enfCuidados.trim() || null,
      enf_dispositivos: form.enfDispositivos.trim() || null,
      enf_educacion: form.enfEducacion.trim() || null,
      enf_indicaciones: form.enfIndicaciones.trim() || null,
    }
  }

  /** Igual a `saveEpicrisis()` de index.html:8779-8787. */
  async function guardar(admId: string): Promise<boolean> {
    try {
      await api.guardarEpicrisis(admId, recolectar())
    } catch {
      return false
    }
    return true
  }

  /** Igual a `dischargeAdm()` de index.html:8790-8797 — pide confirmación antes. */
  async function darDeAlta(admId: string): Promise<boolean> {
    if (!confirm('¿Dar de alta a este paciente?')) return false
    try {
      await api.darDeAlta(admId, recolectar())
    } catch {
      return false
    }
    return true
  }

  /** Igual a `reopenAdm()` de index.html:8800-8804. */
  async function reactivar(admId: string): Promise<boolean> {
    try {
      await api.reactivarAdmision(admId)
    } catch {
      return false
    }
    return true
  }

  /** Igual a `printEpicrisis()` de index.html:8745-8777. */
  async function imprimir(admId: string): Promise<boolean> {
    const datos = await api.cargarDatosImpresionEpicrisis(admId)
    if (!datos) return false
    const { org, userName } = useEstadoStaff()
    imprimirEnPapel(epicrisisHtml(datos, org.value || {}, userName.value))
    return true
  }

  return { form, subTab, inicializado, inicializar, guardar, darDeAlta, reactivar, imprimir }
}
