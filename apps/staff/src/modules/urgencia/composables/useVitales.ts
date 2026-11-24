import { reactive, ref } from 'vue'
import type { Encuentro } from '@redmedica/domain-encuentro'
import * as api from '../api'
import type { VitalSign } from '../types'

/** Igual a `loadVitals()`/`addVital()`/`deleteVital()` de index.html:7162-7227. */
const vitales = ref<VitalSign[]>([])
const cargando = ref(false)

interface FormVital {
  pas: string
  pad: string
  fc: string
  spo2: string
  fr: string
  temp: string
  peso: string
  eva: string
}

function formVacio(): FormVital {
  return { pas: '', pad: '', fc: '', spo2: '', fr: '', temp: '', peso: '', eva: '' }
}

const form = reactive<FormVital>(formVacio())

function numEntero(s: string): number | null {
  const n = parseInt(s, 10)
  return Number.isFinite(n) ? n : null
}
function numDecimal(s: string): number | null {
  const n = parseFloat(s)
  return Number.isFinite(n) ? n : null
}

export function useVitales() {
  async function cargar(enc: Encuentro): Promise<void> {
    cargando.value = true
    vitales.value = await api.cargarVitales(enc)
    cargando.value = false
  }

  /** Igual a `addVital()` de index.html:7205-7218: exige al menos un valor cargado. */
  async function agregar(enc: Encuentro): Promise<{ ok: boolean; error?: string }> {
    const d = {
      bpSystolic: numEntero(form.pas),
      bpDiastolic: numEntero(form.pad),
      heartRate: numEntero(form.fc),
      spo2: numEntero(form.spo2),
      respRate: numEntero(form.fr),
      temperature: numDecimal(form.temp),
      weightKg: numDecimal(form.peso),
      painEva: numEntero(form.eva),
    }
    if (Object.values(d).every((v) => v === null)) return { ok: false, error: 'Cargá al menos un valor' }
    try {
      await api.agregarVital(enc, d)
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'No se pudo registrar' }
    }
    Object.assign(form, formVacio())
    await cargar(enc)
    return { ok: true }
  }

  async function eliminar(enc: Encuentro, id: string): Promise<boolean> {
    try {
      await api.eliminarVital(id)
    } catch {
      return false
    }
    await cargar(enc)
    return true
  }

  return { vitales, cargando, form, cargar, agregar, eliminar }
}
