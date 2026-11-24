import { ref } from 'vue'
import { sb } from '../../../core/supabase'

export interface MedicoDestacadoRed {
  id: string
  nombre: string
  foto?: string
  especialidad?: string
  clinica?: string
  ciudad?: string
  puntaje?: number
  opiniones?: number
  precio?: number | string
  moneda?: string
}

/**
 * El espacio destacado dentro del buscador — igual a `cargarDestacadosApp()`
 * de portal.html:2175-2210. Se pide aparte de la lista de resultados y se
 * deduplica contra ella: si el médico destacado ya aparece abajo, no se
 * repite (verlo dos veces molesta más de lo que suma, y no paga por
 * duplicarse).
 */
export function useDestacadosRed() {
  const destacados = ref<MedicoDestacadoRed[]>([])

  async function cargar(idsEnLista: string[]): Promise<void> {
    destacados.value = []
    try {
      const { data, error } = await sb.rpc('directorio_destacados', { p_cuantos: 2 })
      if (error || !Array.isArray(data) || !data.length) return
      const nuevos = (data as unknown as MedicoDestacadoRed[]).filter((m) => !idsEnLista.includes(m.id))
      if (!nuevos.length) return
      destacados.value = nuevos
      // Se cuenta la aparición: es lo que el médico paga y después mide.
      for (const m of nuevos) {
        sb.rpc('directorio_registrar_vista', { p_professional: m.id, p_que: 'listado' })
      }
    } catch {
      /* sin destacados la búsqueda funciona igual */
    }
  }

  return { destacados, cargar }
}
