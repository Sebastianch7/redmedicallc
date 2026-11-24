import { computed, ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from '../core/supabase'
import type { MedicoResumen } from '../types'

export type Vista = 'portada' | 'resultados'

interface BuscarResponse {
  ok?: boolean
  medicos?: MedicoResumen[]
  total?: number
}

interface FiltrosResponse {
  ok?: boolean
  especialidades?: string[]
  ciudades?: string[]
}

/**
 * Estado compartido de una sola instancia (mismo criterio que useNotify() en
 * ui-kit): el formulario del hero, los chips de la portada y la lista de
 * resultados leen y escriben el mismo estado — igual que las variables
 * globales SOLO_ONLINE/RES del medicos.html original.
 */
const q = ref('')
const especialidad = ref('')
const ciudad = ref('')
const soloOnline = ref(false)
const vista = ref<Vista>('portada')
const buscando = ref(false)
const errorBusqueda = ref(false)
const items = ref<MedicoResumen[]>([])
const total = ref(0)
const especialidadesFiltro = ref<string[]>([])
const ciudadesFiltro = ref<string[]>([])

/** Igual al armado de $('rTitulo').textContent en medicos.html:577-579. */
const titulo = computed(() => {
  const que = soloOnline.value
    ? 'Atienden por videollamada'
    : especialidad.value || (q.value.trim() ? 'Resultados' : 'Todos los profesionales')
  return `${que} · ${total.value}`
})

/** Igual al buscador de medicos.html:529-608 (filtros + buscar + paginación por p_desde). */
export function useBusqueda() {
  async function cargarFiltros(): Promise<void> {
    const r = await resolve<FiltrosResponse>(sb.rpc('directorio_filtros'))
    if (!r.ok || !r.data || !r.data.ok) return
    especialidadesFiltro.value = r.data.especialidades || []
    ciudadesFiltro.value = r.data.ciudades || []
  }

  async function buscar(mas = false): Promise<void> {
    buscando.value = true
    vista.value = 'resultados'
    if (!mas) {
      items.value = []
      total.value = 0
      errorBusqueda.value = false
    }

    const r = await resolve<BuscarResponse>(
      sb.rpc('directorio_buscar', {
        p_texto: q.value.trim() || undefined,
        p_ciudad: ciudad.value || undefined,
        p_especialidad: especialidad.value || undefined,
        p_solo_online: soloOnline.value,
        p_desde: items.value.length,
      })
    )
    buscando.value = false

    if (!r.ok || !r.data || !r.data.ok) {
      if (!mas) errorBusqueda.value = true
      return
    }
    items.value = items.value.concat(r.data.medicos || [])
    total.value = r.data.total || 0
  }

  function buscarEspecialidad(esp: string): void {
    especialidad.value = esp
    q.value = ''
    soloOnline.value = false
    buscar()
  }

  function verOnline(): void {
    especialidad.value = ''
    q.value = ''
    soloOnline.value = true
    buscar()
  }

  /** Igual a volverAPortada() de medicos.html:545-549: siempre sube al tope, aun si ya estaba en la portada (p. ej. al tocar el enlace desde el pie). */
  function volverAPortada(): void {
    vista.value = 'portada'
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return {
    q,
    especialidad,
    ciudad,
    soloOnline,
    vista,
    buscando,
    errorBusqueda,
    items,
    total,
    titulo,
    especialidadesFiltro,
    ciudadesFiltro,
    cargarFiltros,
    buscar,
    buscarEspecialidad,
    verOnline,
    volverAPortada,
  }
}
