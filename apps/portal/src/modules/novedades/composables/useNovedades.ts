import { ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from '../../../core/supabase'

export interface MediaNovedad {
  tipo: 'video' | 'imagen' | string
  url: string
  miniatura?: string
}

export interface Novedad {
  id: string
  tipo: 'promocion' | string
  medico_id?: string
  foto?: string
  autor_tipo: 'redmedica' | string
  autor: string
  verificado?: boolean
  autor_sub?: string
  cuando: string
  titulo?: string
  texto: string
  media?: MediaNovedad[]
}

interface NovedadesResponse {
  ok?: boolean
  novedades?: Novedad[]
  hay_mas?: boolean
}

/**
 * Feed paginado a mano (10 a la vez) — igual a `cargarNovedades()`/`NOV` de
 * portal.html:1966-1987.
 */
export type FiltroNovedades = 'mios' | 'todas'

const CLAVE_FILTRO = 'redmedica.novedades.filtro'

function filtroGuardado(): FiltroNovedades {
  try {
    return localStorage.getItem(CLAVE_FILTRO) === 'todas' ? 'todas' : 'mios'
  } catch {
    return 'mios'
  }
}

/**
 * Filtro "Mis médicos | Todas": por defecto lo que escribieron los médicos que atendieron al paciente
 * (`p_solo_mis_medicos`). La elección se recuerda en este teléfono.
 */
export function useNovedades() {
  const filtro = ref<FiltroNovedades>(filtroGuardado())
  const items = ref<Novedad[]>([])
  const desde = ref(0)
  const hayMas = ref(true)
  const cargando = ref(false)
  const error = ref<string | null>(null)

  async function cargar(reiniciar = false): Promise<void> {
    if (reiniciar) {
      items.value = []
      desde.value = 0
      hayMas.value = true
      error.value = null
    }
    if (cargando.value || !hayMas.value) return
    cargando.value = true
    const pedido = filtro.value
    const r = await resolve<NovedadesResponse>(
      sb.rpc('portal_novedades', { p_desde: desde.value, p_cuantas: 10, p_solo_mis_medicos: pedido === 'mios' })
    )
    // Si mientras tanto cambió el filtro, esta respuesta ya no sirve.
    if (pedido !== filtro.value) return
    if (!r.ok) {
      error.value = r.error.message
      cargando.value = false
      return
    }
    if (r.data.ok) {
      const nuevas = r.data.novedades || []
      items.value = items.value.concat(nuevas)
      desde.value += nuevas.length
      hayMas.value = Boolean(r.data.hay_mas)
    } else {
      hayMas.value = false
    }
    cargando.value = false
  }

  /** ¿Hay algo más nuevo que lo primero de la lista? Se consulta cada tanto mientras el Feed está abierto. */
  const hayNuevas = ref(false)
  async function revisarNuevas(): Promise<void> {
    if (cargando.value || !items.value.length) return
    const r = await resolve<NovedadesResponse>(
      sb.rpc('portal_novedades', { p_desde: 0, p_cuantas: 1, p_solo_mis_medicos: filtro.value === 'mios' })
    )
    const primera = r.ok ? (r.data.novedades || [])[0] : undefined
    if (primera && primera.id !== items.value[0]?.id && !items.value.some((n) => n.id === primera.id)) hayNuevas.value = true
  }

  async function verNuevas(): Promise<void> {
    hayNuevas.value = false
    await cargar(true)
  }

  async function cambiarFiltro(f: FiltroNovedades): Promise<void> {
    if (f === filtro.value) return
    filtro.value = f
    try {
      localStorage.setItem(CLAVE_FILTRO, f)
    } catch {
      /* sin almacenamiento: el filtro vale solo para esta visita */
    }
    cargando.value = false
    hayNuevas.value = false
    await cargar(true)
  }

  return { filtro, items, hayMas, cargando, error, hayNuevas, cargar, cambiarFiltro, revisarNuevas, verNuevas }
}
