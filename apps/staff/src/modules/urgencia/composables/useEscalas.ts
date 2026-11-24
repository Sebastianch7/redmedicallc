import { ref } from 'vue'
import type { Encuentro } from '@redmedica/domain-encuentro'
import * as api from '../api'
import type { NursingScale, TipoEscala } from '../types'

/** Igual a `loadScales()`/`saveScale()` de index.html:7676-7714. */
const escalas = ref<NursingScale[]>([])
const cargando = ref(false)

export function useEscalas() {
  async function cargar(enc: Encuentro): Promise<void> {
    cargando.value = true
    escalas.value = await api.cargarEscalas(enc)
    cargando.value = false
  }

  /** Igual a `saveScale()`: exige puntaje (`numOrNull`). */
  async function guardar(enc: Encuentro, escala: TipoEscala, score: number | null, notes: string): Promise<{ ok: boolean; error?: string }> {
    if (score == null || Number.isNaN(score)) return { ok: false, error: 'Poné el puntaje' }
    try {
      await api.guardarEscala(enc, escala, score, notes)
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'No se pudo registrar' }
    }
    await cargar(enc)
    return { ok: true }
  }

  return { escalas, cargando, cargar, guardar }
}
