/** Igual a `PALETTE` de index.html:1741. */
export const PALETTE = ['#0f4d3d', '#3b82f6', '#8b5cf6', '#e11d48', '#d98324', '#0891b2', '#65a30d', '#db2777']

export interface Formacion {
  titulo: string
  institucion: string
  anio: string
}

/** Un cargo de la experiencia laboral, como en LinkedIn. Mismo formato que `professionals.experiencia`. */
export interface Experiencia {
  cargo: string
  lugar: string
  /** Ciudad y modalidad, ej. "Villa Alemana · Presencial". */
  lugar_fisico?: string
  /** Jornada completa, media jornada, reemplazos… */
  tipo?: string
  desde?: string
  hasta?: string
  detalle?: string
}

/** Estado en memoria del formulario de perfil público — se guarda con el resto del perfil, no al instante. */
export interface PerfilPublicoForm {
  enDirectorio: boolean
  /** Un tercero (API v1) puede reservar con este profesional — solo si además está en el directorio. */
  reservableApi: boolean
  telemedicine: boolean
  estado: string
  bio: string
  aniosExperiencia: string
  registroPublico: string
  precioConsulta: string
  moneda: string
  city: string
  idiomas: string
  formacion: Formacion[]
  experiencia: Experiencia[]
}

export interface MediaItem {
  tipo: 'imagen' | 'video'
  url: string
  ruta: string
}

export interface Sede {
  id?: string
  nombre: string
  direccion: string
  ciudad: string
  telefono: string
  mapa_url: string
  es_online: boolean
  precio: string
}

export interface Professional {
  id: string
  organization_id: string
  name: string
  specialty: string | null
  license: string | null
  phone: string | null
  color: string | null
  slot_minutes: number | null
  en_directorio: boolean
  reservable_api?: boolean
  foto_url: string | null
  bio: string | null
  anios_experiencia: number | null
  registro_publico: string | null
  precio_consulta: number | null
  moneda: string | null
  estado: string | null
  city: string | null
  idiomas: string[] | null
  telemedicine: boolean
  formacion: Formacion[] | null
  experiencia: Experiencia[] | null
  galeria: MediaItem[] | null
  acepta_consultas_red: boolean
  tarifa_plan: number | null
  tarifa_plan_moneda: string | null
  tarifa_plan_acordada_at: string | null
}

export interface Especialidad {
  nombre: string
  icono: string | null
  telemedicina: boolean
  nota_tele: string | null
  orden: number
}

export interface EstadoVE {
  codigo: string
  nombre: string
}

export interface EstadoDestacado {
  ok: boolean
  error?: string
  califica?: boolean
  falta?: string[]
  nota?: string
  lugares_por_busqueda?: number
  puesto_estimado?: number
}

export interface MetricasDirectorioProfesional {
  apareciste_en_busquedas?: number
  miraron_tu_perfil?: number
  saliste_en_la_portada?: number
  citas_conseguidas?: number
  plan_vigente?: boolean
  plan_hasta?: string
}

export type EstadoPublicacion = 'publicada' | 'borrador' | 'en_revision' | 'oculta'

export interface Publicacion {
  id: string
  professional_id: string
  organization_id: string
  autor_tipo: string
  tipo: string
  titulo: string | null
  texto: string
  media: MediaItem[]
  estado: EstadoPublicacion
  publicada_at: string | null
  created_at: string
}

/** Igual a `PUB_ESTADO` de index.html:3877. */
export const PUB_ESTADO: Record<EstadoPublicacion, string> = {
  publicada: 'Publicada',
  borrador: 'Borrador',
  en_revision: 'En revisión',
  oculta: 'Oculta',
}
