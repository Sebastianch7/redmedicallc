import { reactive, ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from '../core/supabase'
import { etiquetaTarifa, montoTarifa, type Tarifa } from '../core/tarifa'

interface PrevisionOpcion {
  codigo: string
  nombre: string
}

const CLAVE = 'redmedica.directorio.prevision'

function guardada(): string {
  try {
    return localStorage.getItem(CLAVE) || ''
  } catch {
    return ''
  }
}

/**
 * Previsión en el directorio público: se elige junto a especialidad y ciudad, y los precios de los resultados y del
 * perfil son los que corresponden (`tarifas_para`, la misma regla que la app y la reserva). Sin sesión: se recuerda
 * en este navegador.
 */
const previsiones = ref<PrevisionOpcion[]>([])
const mia = ref(guardada())
const tarifas = reactive<Record<string, Tarifa>>({})

export function usePrevision() {
  async function cargar(): Promise<void> {
    if (previsiones.value.length) return
    const r = await resolve<PrevisionOpcion[]>(sb.rpc('previsiones_red'))
    previsiones.value = r.ok ? r.data || [] : []
  }

  function elegir(codigo: string): void {
    if (codigo === mia.value) return
    mia.value = codigo
    for (const k of Object.keys(tarifas)) delete tarifas[k]
    try {
      if (codigo) localStorage.setItem(CLAVE, codigo)
      else localStorage.removeItem(CLAVE)
    } catch {
      /* sin almacenamiento: vale para esta visita */
    }
  }

  async function cargarTarifas(ids: string[]): Promise<void> {
    if (!mia.value) return
    const faltan = [...new Set(ids)].filter((id) => !tarifas[id])
    if (!faltan.length) return
    const pedida = mia.value
    const r = await resolve<Record<string, Tarifa>>(sb.rpc('tarifas_para', { p_professionals: faltan, p_prevision: pedida }))
    if (r.ok && pedida === mia.value) Object.assign(tarifas, r.data || {})
  }

  function nombre(codigo: string): string {
    return previsiones.value.find((p) => p.codigo === codigo)?.nombre || codigo
  }

  /** El precio con la previsión elegida; sin previsión elegida, null (se muestra el particular de siempre). */
  function textoTarifa(id: string): { monto: string | null; etiqueta: string; convenio: boolean } | null {
    const t = tarifas[id]
    if (!mia.value || !t) return null
    return { monto: montoTarifa(t), etiqueta: etiquetaTarifa(t, nombre), convenio: t.convenio && !t.sin_tarifa }
  }

  return { previsiones, mia, cargar, elegir, cargarTarifas, textoTarifa }
}
