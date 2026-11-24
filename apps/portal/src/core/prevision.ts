import { reactive, ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from './supabase'
import { etiquetaTarifa, montoTarifa, type Tarifa } from './tarifa'

export interface PrevisionOpcion {
  codigo: string
  nombre: string
  tipo: string
  pais: string | null
}

/**
 * La previsión del paciente y el precio que le corresponde con cada médico. Se elige **antes de ver las horas**
 * (como en MasterKey: modalidad → previsión → especialidad) y queda guardada en su cuenta. El precio sale de la
 * base (`tarifas_para` / `tarifa_consulta`): la misma regla que aplica la reserva y que ve la clínica.
 */
const previsiones = ref<PrevisionOpcion[]>([])
/** '' = todavía no la eligió (se muestra el precio particular). */
const mia = ref('')
const listo = ref(false)
const tarifas = reactive<Record<string, Tarifa>>({})

function nombrePrevision(codigo: string): string {
  return previsiones.value.find((p) => p.codigo === codigo)?.nombre || codigo
}

export function usePrevision() {
  async function cargar(): Promise<void> {
    if (listo.value) return
    const [p, m] = await Promise.all([
      resolve<PrevisionOpcion[]>(sb.rpc('previsiones_red')),
      resolve<{ ok?: boolean; prevision?: string | null }>(sb.rpc('portal_mi_prevision')),
    ])
    previsiones.value = p.ok ? p.data || [] : []
    mia.value = m.ok ? m.data.prevision || '' : ''
    listo.value = true
  }

  async function elegir(codigo: string): Promise<void> {
    if (codigo === mia.value) return
    mia.value = codigo
    for (const k of Object.keys(tarifas)) delete tarifas[k]
    await resolve(sb.rpc('portal_mi_prevision', { p_prevision: codigo || undefined, p_guardar: true }))
  }

  /** El precio de cada médico con la previsión elegida (los que ya están, no se vuelven a pedir). */
  async function cargarTarifas(ids: string[]): Promise<void> {
    const faltan = [...new Set(ids)].filter((id) => !tarifas[id])
    if (!faltan.length) return
    const pedida = mia.value
    const r = await resolve<Record<string, Tarifa>>(sb.rpc('tarifas_para', { p_professionals: faltan, p_prevision: pedida || undefined }))
    if (!r.ok || pedida !== mia.value) return
    Object.assign(tarifas, r.data || {})
  }

  function textoTarifa(id: string): { monto: string | null; etiqueta: string; convenio: boolean } | null {
    const t = tarifas[id]
    if (!t) return null
    return { monto: montoTarifa(t), etiqueta: etiquetaTarifa(t, nombrePrevision), convenio: t.convenio && !t.sin_tarifa }
  }

  return { previsiones, mia, listo, tarifas, cargar, elegir, cargarTarifas, textoTarifa, nombrePrevision }
}
