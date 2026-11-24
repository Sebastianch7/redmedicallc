import { reactive, ref } from 'vue'
import type { Encuentro } from '@redmedica/domain-encuentro'
import * as api from '../api'
import { ymd } from '../../agenda/fechaCalendario'
import type { NursingCatheter } from '../types'

/** Igual a `loadCatheters()`/`saveCatheter()`/`removeCatheter()` de index.html:7715-7773. */
const cateteres = ref<NursingCatheter[]>([])
const cargando = ref(false)

interface FormCateter {
  tipo: string
  ubicacion: string
  fecha: string
  hora: string
  notas: string
}

function ahora(): { fecha: string; hora: string } {
  const d = new Date()
  return { fecha: ymd(d), hora: d.toTimeString().slice(0, 5) }
}

function formVacio(): FormCateter {
  const { fecha, hora } = ahora()
  return { tipo: '', ubicacion: '', fecha, hora, notas: '' }
}

const form = reactive<FormCateter>(formVacio())

export function useCateteres() {
  async function cargar(enc: Encuentro): Promise<void> {
    cargando.value = true
    cateteres.value = await api.cargarCateteres(enc)
    cargando.value = false
  }

  /** Igual a `saveCatheter()` de index.html:7765-7770. */
  async function agregar(enc: Encuentro, tipoDefault: string): Promise<{ ok: boolean; error?: string }> {
    try {
      await api.agregarCateter(enc, { ...form, tipo: form.tipo || tipoDefault })
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'No se pudo registrar' }
    }
    Object.assign(form, formVacio())
    await cargar(enc)
    return { ok: true }
  }

  /** Igual a `removeCatheter()` de index.html:7772 — el `confirm()` lo pide el componente. */
  async function retirar(enc: Encuentro, id: string): Promise<boolean> {
    try {
      await api.retirarCateter(id)
    } catch {
      return false
    }
    await cargar(enc)
    return true
  }

  return { cateteres, cargando, form, cargar, agregar, retirar }
}
