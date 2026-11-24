import { ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from '../core/supabase'
import type { MedicoResumen } from '../types'

export interface Especialidad {
  nombre: string
  icono?: string | null
  cuantos: number
}

export interface Cifras {
  medicos?: number
  especialidades?: number
  estados?: number
  clinicas?: number
  opiniones?: number
}

export interface OpinionReciente {
  medico_id: string
  medico: string
  especialidad?: string | null
  foto?: string | null
  puntaje: number
  texto: string
  de: string
}

export interface PortadaData {
  ok: boolean
  cifras?: Cifras
  especialidades?: Especialidad[]
  mejores?: MedicoResumen[]
  nuevos?: MedicoResumen[]
  opiniones?: OpinionReciente[]
}

// Singleton — igual que useBusqueda(): el hero (sugeridas) y la vista de
// Portada leen los mismos datos, no dos copias independientes.
const cargando = ref(false)
const error = ref(false)
const datos = ref<PortadaData | null>(null)

/** Igual a cargarPortada() en medicos.html:424-439 (sin la parte de destacados, ver useDestacados). */
export function usePortada() {
  async function cargar(): Promise<void> {
    cargando.value = true
    error.value = false
    const r = await resolve<PortadaData>(sb.rpc('directorio_portada'))
    if (!r.ok || !r.data || !r.data.ok) {
      error.value = true
    } else {
      datos.value = r.data
    }
    cargando.value = false
  }

  return { cargando, error, datos, cargar }
}
