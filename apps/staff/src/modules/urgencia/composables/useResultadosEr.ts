import { reactive, ref } from 'vue'
import * as api from '../api'
import { auditLogger } from '../../../core/audit'
import { ymd } from '../../agenda/fechaCalendario'
import type { CategoriaExamen, ExamResult } from '../types'

/**
 * "Resultados" de un paciente (no de un encuentro puntual: un resultado le
 * sirve a cualquier atención suya) — igual a `curResults`/`loadResults()`/
 * `addResult()`/`renderResChips()` de index.html:7912-7989. Nombrado
 * `useResultadosEr` (no `useResultados`) para no chocar con el futuro
 * `modules/resultados` de `apps/portal`, que es otra cosa.
 */
const resultados = ref<ExamResult[]>([])
const filtro = ref<CategoriaExamen | 'todos'>('todos')
const cargando = ref(false)

function formVacio() {
  return { category: 'laboratorio' as CategoriaExamen, status: 'solicitado' as const, name: '', performedAt: ymd(new Date()), report: '', fileUrl: '' }
}
const form = reactive(formVacio())

export function useResultadosEr() {
  async function cargar(patientId: string): Promise<void> {
    cargando.value = true
    resultados.value = await api.cargarResultados(patientId, filtro.value)
    cargando.value = false
    void auditLogger.recordReadAudit('ver_resultados', 'patient', patientId, patientId, 'Consultó los resultados de exámenes')
  }

  async function elegirFiltro(patientId: string, f: CategoriaExamen | 'todos'): Promise<void> {
    filtro.value = f
    await cargar(patientId)
  }

  /** Igual a `addResult()` de index.html:7977-7987. */
  async function agregar(patientId: string, erVisitId: string): Promise<{ ok: boolean; error?: string }> {
    if (!form.name.trim()) return { ok: false, error: 'Escribí el nombre del examen' }
    try {
      await api.agregarResultado(patientId, erVisitId, form)
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'No se pudo agregar' }
    }
    Object.assign(form, formVacio())
    await cargar(patientId)
    return { ok: true }
  }

  return { resultados, filtro, cargando, form, cargar, elegirFiltro, agregar }
}
