import { sb } from '../../core/supabase'

/**
 * Panel de la administración de RedMédica (no de una clínica): altas de
 * clínicas al directorio y moderación de publicaciones y opiniones. Todo pasa
 * por funciones de la base que exigen `es_admin_plataforma()` y dejan registro
 * en la auditoría de la clínica afectada (supabase/_respaldo_plataforma/2026-10-06).
 */
export interface ClinicaPlataforma {
  id: string
  nombre: string
  ciudad: string | null
  pais: string | null
  en_directorio: boolean
  estado: string | null
  origen: string | null
  contacto: string | null
  telefono: string | null
  creada: string
  demo: boolean
  profesionales: number
  usuarios: number
  pendiente: boolean
}

export interface PublicacionPlataforma {
  id: string
  titulo: string | null
  texto: string
  tipo: string
  estado: string
  oculta_motivo: string | null
  moderada_at: string | null
  fecha: string
  autor: string
  clinica: string | null
}

export interface OpinionPlataforma {
  id: string
  puntaje: number
  texto: string | null
  respuesta: string | null
  estado: string
  oculta_motivo: string | null
  moderada_at: string | null
  fecha: string
  denunciada: boolean
  profesional: string | null
  clinica: string | null
}

type Respuesta<T> = { ok: true } & T
type Error = { ok: false; error: string }

async function llamar<T>(fn: string, args?: Record<string, unknown>): Promise<Respuesta<T> | Error> {
  const { data, error } = await sb.rpc(fn as never, args as never)
  if (error) return { ok: false, error: 'No se pudo completar. Probá de nuevo.' }
  return data as unknown as Respuesta<T> | Error
}

export const listarClinicas = () => llamar<{ clinicas: ClinicaPlataforma[] }>('plataforma_clinicas')
export const decidirClinica = (org: string, decision: 'aprobar' | 'rechazar' | 'quitar', motivo?: string) =>
  llamar<object>('plataforma_decidir_clinica', { p_org: org, p_decision: decision, p_motivo: motivo || null })
export const listarPublicaciones = () => llamar<{ items: PublicacionPlataforma[] }>('plataforma_contenido', { p_tipo: 'publicaciones' })
export const listarOpiniones = () => llamar<{ items: OpinionPlataforma[] }>('plataforma_contenido', { p_tipo: 'opiniones' })
export const moderar = (tipo: 'publicacion' | 'opinion', id: string, ocultar: boolean, motivo?: string) =>
  llamar<object>('plataforma_moderar', { p_tipo: tipo, p_id: id, p_ocultar: ocultar, p_motivo: motivo || null })

/** Tercero con acceso a la API v1 (`plataforma_api_clientes`, supabase/_respaldo_api_terceros). La clave nunca vuelve: solo su prefijo. */
export interface ClienteApi {
  id: string
  nombre: string
  contacto: string | null
  prefijo: string
  entorno: 'prueba' | 'produccion'
  permisos: string[]
  limite_por_minuto: number
  activa: boolean
  creada_at: string
  revocada_at: string | null
  ultimo_uso_at: string | null
  clinicas: { id: string; nombre: string }[]
  llamadas_24h: number
  reservas: number
}

export async function listarClientesApi(): Promise<{ ok: true; clientes: ClienteApi[] } | { ok: false; error: string }> {
  const { data, error } = await sb.rpc('plataforma_api_clientes')
  if (error) return { ok: false, error: error.message }
  const d = data as unknown as { ok: boolean; error?: string; clientes?: ClienteApi[] }
  return d.ok ? { ok: true, clientes: d.clientes || [] } : { ok: false, error: d.error || 'No se pudo cargar' }
}

/** Devuelve la clave en claro: se muestra una sola vez. */
export async function crearClienteApi(p: {
  nombre: string
  contacto: string
  entorno: 'prueba' | 'produccion'
  organizaciones: string[]
  permisos: string[]
  limite: number
}): Promise<{ ok: true; clave: string } | { ok: false; error: string }> {
  const { data, error } = await sb.rpc('plataforma_api_crear', {
    p_nombre: p.nombre,
    p_contacto: p.contacto,
    p_entorno: p.entorno,
    p_organizaciones: p.organizaciones,
    p_permisos: p.permisos,
    p_limite: p.limite,
  })
  if (error) return { ok: false, error: error.message }
  const d = data as unknown as { ok: boolean; error?: string; clave?: string }
  return d.ok && d.clave ? { ok: true, clave: d.clave } : { ok: false, error: d.error || 'No se pudo crear' }
}

export async function revocarClienteApi(id: string): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await sb.rpc('plataforma_api_revocar', { p_id: id })
  if (error) return { ok: false, error: error.message }
  return data as unknown as { ok: boolean; error?: string }
}
