import { reactive, ref } from 'vue'
import * as api from '../api'
import type { AdmisionFicha, IngresoData, SegmentoFisico } from '../types'

/** Igual al `pane-ingreso`/`saveIngreso(id)` de index.html:8275-8303 y :8679-8688. */
export interface FormIngreso {
  motivo: string
  historia: string
  hipotesis: string
  procedencia: string
  antecedentes: string
  dx: string
  examtipo: 'segmentario' | 'general'
  general: string
  seg: Record<SegmentoFisico, string>
}

function segVacio(): Record<SegmentoFisico, string> {
  return {
    cabeza: '',
    isocoria: '',
    rfm: '',
    piel: '',
    cuello: '',
    extremidades: '',
    torax: '',
    corazon: '',
    pulmones: '',
    mamas: '',
    abdomen: '',
    hernias: '',
    neurologico: '',
    tacto_ginecologico: '',
    tacto_rectal: '',
  }
}

function formVacio(): FormIngreso {
  return { motivo: '', historia: '', hipotesis: '', procedencia: '', antecedentes: '', dx: '', examtipo: 'segmentario', general: '', seg: segVacio() }
}

const form = reactive<FormIngreso>(formVacio())
const inicializado = ref(false)

export function useIngresoAdmision() {
  /**
   * Igual a los valores por defecto que arma `openAdmFicha()` al pintar
   * `pane-ingreso` (index.html:8278-8299): si `ingreso_data` está vacío, el
   * motivo/diagnóstico caen a `reason`/`diagnosis` de la admisión, y los
   * antecedentes sugieren alergias + antecedentes médicos ya cargados en la
   * ficha del paciente.
   */
  function inicializar(a: AdmisionFicha): void {
    const ig = a.ingreso_data || {}
    form.motivo = ig.motivo || a.reason || ''
    form.historia = ig.historia || ''
    form.hipotesis = ig.hipotesis || ''
    form.procedencia = ig.procedencia || ''
    form.antecedentes = ig.antecedentes || [a.patients?.allergies ? 'Alergias: ' + a.patients.allergies : '', a.patients?.medical_history || ''].filter(Boolean).join('\n')
    form.dx = ig.dx || a.diagnosis || ''
    form.examtipo = ig.examtipo || 'segmentario'
    form.general = ig.general || ''
    Object.assign(form.seg, segVacio(), ig.seg || {})
    inicializado.value = true
  }

  /** Igual a `saveIngreso(id)` de index.html:8679-8688. */
  async function guardar(admId: string): Promise<boolean> {
    const seg: Partial<Record<SegmentoFisico, string>> = {}
    for (const k of Object.keys(form.seg) as SegmentoFisico[]) {
      const v = form.seg[k].trim()
      if (v) seg[k] = v
    }
    const data: IngresoData = {
      motivo: form.motivo.trim(),
      historia: form.historia.trim(),
      hipotesis: form.hipotesis.trim(),
      procedencia: form.procedencia.trim(),
      antecedentes: form.antecedentes.trim(),
      dx: form.dx.trim(),
      examtipo: form.examtipo,
      general: form.general.trim(),
      seg,
    }
    try {
      await api.guardarIngresoMedico(admId, data)
    } catch {
      return false
    }
    return true
  }

  return { form, inicializado, inicializar, guardar }
}
