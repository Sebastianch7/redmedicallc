import { ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from '../core/supabase'

interface Formacion {
  anio?: string | number | null
  titulo?: string | null
  institucion?: string | null
}

export interface ExperienciaPerfil {
  cargo: string
  lugar: string
  lugar_fisico?: string
  tipo?: string
  desde?: string
  hasta?: string
  detalle?: string
}

export interface MediaPerfil {
  tipo: 'imagen' | 'video'
  url: string
}

export interface PublicacionPerfil {
  id: string
  titulo?: string | null
  /** Recortado a 320 caracteres por `perfil_medico`. */
  texto: string
  media?: MediaPerfil[]
  cuando?: string | null
}

interface Sede {
  online?: boolean
  nombre?: string | null
  direccion?: string | null
  ciudad?: string | null
  telefono?: string | null
  mapa?: string | null
}

interface OpinionPerfil {
  de: string
  puntaje: number
  texto?: string | null
  respuesta?: string | null
}

/**
 * A propósito NO extiende `MedicoResumen`: el RPC `perfil_medico` reusa el
 * nombre `opiniones` para algo distinto de lo que significa en
 * `directorio_portada`/`directorio_buscar` (ahí es un conteo `number`, acá
 * es el array de reseñas en sí) — mismo campo, dos formas según el RPC.
 */
export interface PerfilMedicoData {
  ok?: boolean
  id: string
  nombre: string
  especialidad?: string | null
  clinica?: string | null
  ciudad?: string | null
  foto?: string | null
  bio?: string | null
  puntaje?: number | null
  precio?: number | null
  moneda?: string | null
  destacado?: boolean
  atiende_online?: boolean
  verificado?: boolean
  registro?: string | null
  anios_experiencia?: number | null
  idiomas?: string[]
  minutos_por_consulta?: number | null
  cuantas_opiniones?: number | null
  formacion?: Formacion[]
  experiencia?: ExperienciaPerfil[]
  publicaciones?: PublicacionPerfil[]
  galeria?: MediaPerfil[]
  sedes?: Sede[]
  opiniones?: OpinionPerfil[]
}

interface HorariosResponse {
  ok?: boolean
  horarios?: string[]
}

/** Igual a verPerfil(id) en medicos.html:611-676. */
export function usePerfilMedico() {
  const cargando = ref(false)
  const error = ref(false)
  const perfil = ref<PerfilMedicoData | null>(null)
  const horarios = ref<string[]>([])

  async function cargar(id: string): Promise<void> {
    cargando.value = true
    error.value = false
    perfil.value = null
    horarios.value = []

    const [p, h] = await Promise.all([
      resolve<PerfilMedicoData>(sb.rpc('perfil_medico', { p_professional: id })),
      resolve<HorariosResponse>(sb.rpc('directorio_horarios', { p_professional: id, p_dias: 7 })),
    ])
    // Fire-and-forget, igual que el original: se registra la vista sin
    // esperar ni manejar su error (medicos.html:619).
    sb.rpc('directorio_registrar_vista', { p_professional: id, p_que: 'perfil' })

    cargando.value = false

    if (!p.ok || !p.data || !p.data.ok) {
      error.value = true
      return
    }
    perfil.value = p.data
    horarios.value = h.ok && h.data?.ok && h.data.horarios ? h.data.horarios.slice(0, 12) : []
  }

  return { cargando, error, perfil, horarios, cargar }
}
