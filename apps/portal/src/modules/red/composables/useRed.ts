import { computed, ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from '../../../core/supabase'

export interface Sede {
  nombre?: string
  online?: boolean
  direccion?: string
  ciudad?: string
  telefono?: string
  mapa?: string
  precio?: number | string
  moneda?: string
}

export interface MedicoRed {
  id: string
  nombre: string
  foto?: string
  especialidad?: string
  verificado?: boolean
  registro?: string
  puntaje?: number
  opiniones?: number
  plan?: boolean
  sedes?: Sede[]
}

export interface EspecialidadRed {
  nombre: string
  cuantos: number
  icono?: string
  nota?: string
}

export interface EstadoRed {
  codigo: string
  nombre: string
  cuantos: number
}

interface RedResponse {
  ok?: boolean
  medicos?: MedicoRed[]
  especialidades?: EspecialidadRed[]
  estados?: EstadoRed[]
}

interface TeleTope {
  usadas: number
  tope: number
}


const red = ref<RedResponse | null>(null)
const q = ref('')
const estado = ref('')
const especialidadElegida = ref<string | null>(null)
/** `'__busqueda__'` marca que se está mostrando resultado de texto libre, no una especialidad — igual a `RED_ESP` de portal.html:2044. */
const BUSQUEDA = '__busqueda__'
const cargando = ref(false)
const error = ref<string | null>(null)
const teleTope = ref<TeleTope | null>(null)

let temporizadorDebounce: ReturnType<typeof setTimeout> | null = null

/**
 * Buscador de la red — igual a `cargarRed()`/`filtrarRed()`/`pintarEspecialidades()`
 * de portal.html:2033-2170. Reactivo: los `computed` de abajo reemplazan el
 * "pintar de nuevo a mano" del original.
 */
export function useRed() {
  async function cargar(): Promise<void> {
    cargando.value = true
    error.value = null
    // El tope de teleconsultas se pide junto con la red — el aviso va arriba de la lista.
    resolve<{ ok?: boolean; usadas?: number; tope?: number }>(sb.rpc('portal_mis_teleconsultas'))
      .then((r) => {
        if (r.ok && r.data.ok) teleTope.value = { usadas: r.data.usadas || 0, tope: r.data.tope || 3 }
      })
      .catch(() => {})

    const r = await resolve<RedResponse>(
      sb.rpc('portal_network', {
        p_estado: estado.value || undefined,
        p_especialidad: undefined,
        p_busqueda: q.value.trim() || undefined,
      })
    )
    cargando.value = false
    if (!r.ok) {
      error.value = r.error.message
      return
    }
    red.value = r.data

    // Buscando por texto no tiene sentido el paso de especialidades: ya filtró.
    if (q.value.trim()) especialidadElegida.value = BUSQUEDA
    // Al cambiar de estado puede desaparecer la especialidad que estaba mirando.
    else if (
      especialidadElegida.value &&
      especialidadElegida.value !== BUSQUEDA &&
      !(r.data.medicos || []).some((x) => x.especialidad === especialidadElegida.value)
    ) {
      especialidadElegida.value = null
    }
  }

  /** Debounce de 350ms — igual a `buscarConDemora()` de portal.html:2049-2052 (once teclas no son once consultas). */
  function buscarConDemora(): void {
    if (temporizadorDebounce) clearTimeout(temporizadorDebounce)
    temporizadorDebounce = setTimeout(() => {
      especialidadElegida.value = null
      cargar()
    }, 350)
  }

  function elegirEspecialidad(nombre: string): void {
    especialidadElegida.value = nombre
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  function volverEspecialidades(): void {
    especialidadElegida.value = null
  }
  function limpiarBusqueda(): void {
    q.value = ''
    especialidadElegida.value = null
    cargar()
  }

  const especialidadesOrdenadas = computed(() =>
    [...(red.value?.especialidades || [])].sort((a, b) => b.cuantos - a.cuantos || a.nombre.localeCompare(b.nombre, 'es'))
  )

  const enBusqueda = computed(() => especialidadElegida.value === BUSQUEDA)

  const medicosFiltrados = computed<MedicoRed[]>(() => {
    if (!red.value || !especialidadElegida.value) return []
    return enBusqueda.value
      ? red.value.medicos || []
      : (red.value.medicos || []).filter((x) => x.especialidad === especialidadElegida.value)
  })

  const notaEspecialidad = computed(() => {
    if (enBusqueda.value || !especialidadElegida.value) return null
    return (red.value?.especialidades || []).find((e) => e.nombre === especialidadElegida.value)?.nota || null
  })

  return {
    red,
    q,
    estado,
    especialidadElegida,
    cargando,
    error,
    teleTope,
    especialidadesOrdenadas,
    enBusqueda,
    medicosFiltrados,
    notaEspecialidad,
    cargar,
    buscarConDemora,
    elegirEspecialidad,
    volverEspecialidades,
    limpiarBusqueda,
  }
}
