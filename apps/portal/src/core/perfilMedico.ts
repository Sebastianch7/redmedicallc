import { ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from './supabase'
import { useMostrarAgenda } from './mostrarAgenda'

export interface SedeMedico {
  nombre?: string
  online?: boolean
  direccion?: string
  ciudad?: string
  telefono?: string
  mapa?: string
  precio?: number | string
  moneda?: string
}

export interface FormacionMedico {
  titulo?: string
  institucion?: string
  anio?: string | number
}

export interface MediaMedico {
  tipo: 'video' | 'imagen' | string
  url: string
  miniatura?: string
}

export interface PublicacionMedico {
  titulo?: string
  texto: string
  media?: MediaMedico[]
  cuando: string
}

export interface OpinionMedico {
  de: string
  cuando?: string
  puntaje: number
  texto?: string
  respuesta?: string
}

/** Un cargo de la experiencia laboral (`professionals.experiencia`). */
export interface ExperienciaMedico {
  cargo: string
  lugar: string
  lugar_fisico?: string
  tipo?: string
  desde?: string
  hasta?: string
  detalle?: string
}

export interface PerfilMedicoCompleto {
  ok?: boolean
  error?: string
  nombre: string
  /** false: no está publicado en el directorio y se ve solo porque te atendió (no se agenda por la app). */
  en_directorio?: boolean
  foto?: string
  especialidad?: string
  clinica?: string
  ciudad?: string
  puntaje?: number
  cuantas_opiniones?: number
  reparto?: number[]
  bio?: string
  registro?: string
  anios_experiencia?: number
  precio?: number | string
  moneda?: string
  idiomas?: string[]
  sedes?: SedeMedico[]
  formacion?: FormacionMedico[]
  experiencia?: ExperienciaMedico[]
  galeria?: MediaMedico[]
  publicaciones?: PublicacionMedico[]
  opiniones?: OpinionMedico[]
}

const abiertoId = ref<string | null>(null)
const perfil = ref<PerfilMedicoCompleto | null>(null)
const cargando = ref(false)
const error = ref<string | null>(null)

/**
 * Perfil de médico embebido — igual a `verPerfilMedico()`/`cerrarPerfilMedico()`
 * de portal.html:2431-2553. Singleton a nivel de app (mismo criterio que
 * `useHojaCuenta()`): lo abren desde el buscador (`modules/red`), desde el
 * promocionado de Inicio y desde los destacados dentro del buscador — un
 * solo overlay, no una instancia por cada lugar que lo dispara.
 *
 * **Decisión de alcance (T3.red.2):** se duplica deliberadamente en vez de
 * reusar el `PerfilMedico.vue` de `apps/directorio` — son apps
 * independientes (sin paquete compartido de UI entre ellas) y el contenido
 * real difiere (acá no hay sesión previa a mostrarlo, pero sí un flujo de
 * agendar incrustado que `directorio` no tiene).
 */
export function usePerfilMedico() {
  async function abrir(id: string): Promise<void> {
    abiertoId.value = id
    perfil.value = null
    error.value = null
    cargando.value = true
    useMostrarAgenda().mostrandoAgenda.value = false
    // Los horarios no se piden acá: recién al tocar "Agendar", que es cuando importan.
    const r = await resolve<PerfilMedicoCompleto>(sb.rpc('perfil_medico', { p_professional: id }))
    cargando.value = false
    if (!r.ok) {
      error.value = r.error.message
      return
    }
    if (!r.data.ok) {
      error.value = 'No pudimos abrir este perfil.'
      return
    }
    perfil.value = r.data
  }

  function cerrar(): void {
    abiertoId.value = null
    perfil.value = null
    error.value = null
    useMostrarAgenda().mostrandoAgenda.value = false
  }

  return { abiertoId, perfil, cargando, error, abrir, cerrar }
}
