/**
 * Funciones de acceso a datos del módulo, sin estado — separadas de los
 * composables/componentes para que la lógica de cada acción (qué tabla, qué
 * bucket, qué RPC) quede en un solo lugar. Traducción directa de las
 * funciones sueltas de index.html (`loadProfessionals`, `addProfessional`,
 * `saveProfessional`, `deleteProfessional`, `subirFotoProfesional`,
 * `quitarFotoProfesional`, `subirAGaleria`, `quitarDeGaleria`, `cargarSedes`,
 * `guardarSedes`, `adherirAlPlan`, `retirarDelPlan`, `cargarEstadoDirectorio`,
 * `cargarMetricasDirectorio`, `listarPublicaciones`, `guardarPublicacion`,
 * `cambiarEstadoPub`, `borrarPublicacion`, `subirMediaPublicacion`).
 */
import { sb } from '../../core/supabase'
import type { Json, TablesUpdate } from '@redmedica/supabase-types'
import type {
  Especialidad,
  EstadoDestacado,
  EstadoPublicacion,
  EstadoVE,
  Experiencia,
  Formacion,
  MediaItem,
  MetricasDirectorioProfesional,
  Professional,
  Publicacion,
  Sede,
} from './types'

const MB25 = 25 * 1024 * 1024

function extensionDe(nombreArchivo: string): string {
  return (nombreArchivo.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
}

/** Igual a `cargarCatalogos()` de index.html:2440-2449. */
export async function cargarCatalogos(): Promise<{ especialidades: Especialidad[]; estadosVe: EstadoVE[] }> {
  const [e, s] = await Promise.all([
    sb.from('especialidades').select('nombre,icono,telemedicina,nota_tele,orden').eq('activa', true).order('orden'),
    sb.from('estados_ve').select('codigo,nombre').order('orden'),
  ])
  return { especialidades: (e.data as Especialidad[]) || [], estadosVe: (s.data as EstadoVE[]) || [] }
}

/** Igual a `loadProfessionals()` de index.html:2425-2429. */
export async function cargarProfesionales(): Promise<Professional[]> {
  const { data, error } = await sb.from('professionals').select('*').order('name')
  if (error) throw new Error(error.message)
  return (data as Professional[]) || []
}

/** Igual a `addProfessional()` de index.html:3586-3597. */
export async function agregarProfesional(
  orgId: string,
  datos: { name: string; specialty: string; license: string; phone: string; color: string }
): Promise<void> {
  const { error } = await sb.from('professionals').insert({
    organization_id: orgId,
    name: datos.name,
    specialty: datos.specialty.trim() || null,
    license: datos.license.trim() || null,
    phone: datos.phone.trim() || null,
    color: datos.color,
  })
  if (error) throw new Error(error.message)
}

/** Igual a `saveProfessional()` de index.html:4323-4370 (perfil público + sedes incluidos por separado). */
export async function guardarProfesional(id: string, cambios: TablesUpdate<'professionals'>): Promise<void> {
  const { error } = await sb.from('professionals').update(cambios).eq('id', id)
  if (error) throw new Error(error.message)
}

/**
 * Igual a `deleteProfessional()` de index.html:4371-4376: eliminar un
 * profesional borra en cascada sus citas (a nivel de base) — el aviso
 * explícito antes de confirmar vive en el componente, no acá.
 */
export async function eliminarProfesional(id: string): Promise<void> {
  const { error } = await sb.from('professionals').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/** Sube la foto a la carpeta de la clínica y devuelve su dirección pública (todavía sin guardarla en la ficha). */
export async function subirArchivoFoto(orgId: string, id: string, file: File): Promise<string> {
  if (file.size > 3 * 1024 * 1024) throw new Error('La imagen pesa más de 3 MB.')
  const ruta = `${orgId}/${id}-${Date.now()}.${extensionDe(file.name)}`
  const { error: eUp } = await sb.storage.from('fotos-medicos').upload(ruta, file, { contentType: file.type, upsert: true })
  if (eUp) throw new Error('No se pudo subir: ' + eUp.message)
  const { data: pub } = sb.storage.from('fotos-medicos').getPublicUrl(ruta)
  return pub?.publicUrl || ''
}

/** Igual a `subirFotoProfesional()` de index.html:4145-4167. */
export async function subirFotoProfesional(orgId: string, id: string, file: File): Promise<string> {
  const url = await subirArchivoFoto(orgId, id, file)
  const { error: eDb } = await sb.from('professionals').update({ foto_url: url }).eq('id', id)
  if (eDb) throw new Error('Se subió pero no se guardó: ' + eDb.message)
  return url
}

/** Igual a `quitarFotoProfesional()` de index.html:4169-4178. */
export async function quitarFotoProfesional(id: string): Promise<void> {
  const { error } = await sb.from('professionals').update({ foto_url: null }).eq('id', id)
  if (error) throw new Error(error.message)
}

/** Igual a `subirAGaleria()` de index.html:3957-3986 (se guarda al instante, no espera al botón Guardar). */
export async function subirAGaleria(orgId: string, profId: string, file: File, galeriaActual: MediaItem[]): Promise<MediaItem[]> {
  if (file.size > MB25) {
    throw new Error(`Pesa ${(file.size / 1048576).toFixed(1)} MB. El máximo son 25 MB — recortá el video o bajale la calidad.`)
  }
  const esVideo = file.type.startsWith('video/')
  const ruta = `${orgId}/${profId}-${Date.now()}.${extensionDe(file.name)}`
  const { error: eUp } = await sb.storage.from('publicaciones').upload(ruta, file, { contentType: file.type, upsert: false })
  if (eUp) throw new Error('No se pudo subir: ' + eUp.message)
  const { data: pub } = sb.storage.from('publicaciones').getPublicUrl(ruta)
  const nueva: MediaItem[] = [...galeriaActual, { tipo: esVideo ? 'video' : 'imagen', url: pub?.publicUrl || '', ruta }]
  const { error: eDb } = await sb.from('professionals').update({ galeria: nueva as unknown as Json }).eq('id', profId)
  if (eDb) throw new Error('Se subió pero no se guardó: ' + eDb.message)
  return nueva
}

/**
 * Igual a `quitarDeGaleria()` de index.html:3988-4001. El archivo se borra
 * del bucket después de sacarlo de la ficha: si el borrado falla, queda un
 * archivo huérfano, que es menos grave que una ficha apuntando a algo que ya
 * no existe (comentario original preservado en el `.md` del hallazgo).
 */
export async function quitarDeGaleria(profId: string, galeriaActual: MediaItem[], i: number): Promise<MediaItem[]> {
  const m = galeriaActual[i]
  const nueva = galeriaActual.filter((_, idx) => idx !== i)
  const { error } = await sb.from('professionals').update({ galeria: nueva as unknown as Json }).eq('id', profId)
  if (error) throw new Error(error.message)
  if (m?.ruta) void sb.storage.from('publicaciones').remove([m.ruta])
  return nueva
}

/** Igual a `cargarSedes()` de index.html:4013-4026. */
export async function cargarSedes(profId: string): Promise<Sede[]> {
  const { data, error } = await sb.from('sedes').select('*').eq('professional_id', profId).eq('activa', true).order('orden')
  if (error) throw new Error(error.message)
  return (data || []).map((s: Record<string, unknown>) => ({
    id: s.id as string,
    nombre: (s.nombre as string) || '',
    direccion: (s.direccion as string) || '',
    ciudad: (s.ciudad as string) || '',
    telefono: (s.telefono as string) || '',
    mapa_url: (s.mapa_url as string) || '',
    es_online: !!s.es_online,
    precio: s.precio == null ? '' : String(s.precio),
  }))
}

/** Igual a `guardarSedes()` de index.html:4088-4111. */
export async function guardarSedes(orgId: string, profId: string, sedes: Sede[], bajaIds: string[]): Promise<void> {
  if (bajaIds.length) {
    const { error } = await sb.from('sedes').update({ activa: false }).in('id', bajaIds)
    if (error) throw new Error(error.message)
  }
  const num = (v: string): number | null => {
    const n = parseFloat(v)
    return isNaN(n) ? null : n
  }
  for (let i = 0; i < sedes.length; i++) {
    const s = sedes[i]
    if (!String(s.nombre || '').trim()) continue
    const fila = {
      professional_id: profId,
      organization_id: orgId,
      nombre: s.nombre.trim(),
      direccion: (s.direccion || '').trim() || null,
      ciudad: (s.ciudad || '').trim() || null,
      telefono: (s.telefono || '').trim() || null,
      mapa_url: (s.mapa_url || '').trim() || null,
      es_online: !!s.es_online,
      precio: num(s.precio),
      orden: i,
      activa: true,
    }
    const { error } = s.id ? await sb.from('sedes').update(fila).eq('id', s.id) : await sb.from('sedes').insert(fila)
    if (error) throw new Error('Dirección ' + (i + 1) + ': ' + error.message)
  }
}

/** Igual a `adherirAlPlan()` de index.html:4221-4235. */
export async function adherirAlPlan(id: string, tarifa: number, moneda: string): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await sb.rpc('plan_adherir', { p_professional: id, p_tarifa: tarifa, p_moneda: moneda })
  const d = data as { ok?: boolean; error?: string } | null
  if (error || (d && !d.ok)) return { ok: false, error: d?.error || error?.message }
  return { ok: true }
}

/** Igual a `retirarDelPlan()` de index.html:4237-4245. */
export async function retirarDelPlan(id: string): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await sb.rpc('plan_retirar', { p_professional: id })
  const d = data as { ok?: boolean; error?: string } | null
  if (error || (d && !d.ok)) return { ok: false, error: d?.error || error?.message }
  return { ok: true }
}

/** Igual a `cargarEstadoDirectorio()` de index.html:4251-4282. */
export async function cargarEstadoDirectorio(id: string): Promise<EstadoDestacado | null> {
  const { data, error } = await sb.rpc('directorio_estado_destacado', { p_professional: id })
  if (error) return null
  return data as unknown as EstadoDestacado
}

/** Igual a `cargarMetricasDirectorio()` de index.html:4287-4321. */
export async function cargarMetricasDirectorio(id: string): Promise<MetricasDirectorioProfesional | null> {
  const { data, error } = await sb.rpc('directorio_metricas', { p_professional: id, p_dias: 30 })
  const d = data as unknown as { ok?: boolean; profesionales?: MetricasDirectorioProfesional[] } | null
  if (error || !d || !d.ok) return null
  return (d.profesionales || [])[0] || null
}

/** Igual a `listarPublicaciones()` de index.html:3880-3912. */
export async function listarPublicaciones(profId: string): Promise<Publicacion[]> {
  const { data, error } = await sb.from('publicaciones').select('*').eq('professional_id', profId).order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return (data as unknown as Publicacion[]) || []
}

/** Igual a `guardarPublicacion()` de index.html:3856-3874. */
export async function guardarPublicacion(
  orgId: string,
  profId: string,
  titulo: string,
  texto: string,
  media: MediaItem[],
  estado: 'publicada' | 'borrador'
): Promise<void> {
  const { error } = await sb.from('publicaciones').insert({
    autor_tipo: 'profesional',
    professional_id: profId,
    organization_id: orgId,
    tipo: 'nota',
    titulo: titulo || null,
    texto,
    media: media as unknown as Json,
    estado,
    publicada_at: estado === 'publicada' ? new Date().toISOString() : null,
  })
  if (error) throw new Error(error.message)
}

/**
 * Corrige título, texto y fotos de una publicación ya creada. No toca el
 * estado ni `publicada_at`: editar una nota publicada no la hace "nueva" en el
 * directorio. Los archivos que se sacaron se borran del bucket recién después
 * de guardar — si el borrado falla queda un huérfano, no un post roto.
 */
export async function editarPublicacion(id: string, titulo: string, texto: string, media: MediaItem[], mediaAntes: MediaItem[]): Promise<void> {
  const { error } = await sb
    .from('publicaciones')
    .update({ titulo: titulo || null, texto, media: media as unknown as Json })
    .eq('id', id)
  if (error) throw new Error(error.message)
  const sigue = new Set(media.map((m) => m.ruta))
  const quitadas = mediaAntes.map((m) => m.ruta).filter((r): r is string => !!r && !sigue.has(r))
  if (quitadas.length) void sb.storage.from('publicaciones').remove(quitadas)
}

/** Igual a `cambiarEstadoPub()` de index.html:3914-3921. */
export async function cambiarEstadoPub(id: string, estado: EstadoPublicacion): Promise<void> {
  const campos: TablesUpdate<'publicaciones'> = { estado }
  if (estado === 'publicada') campos.publicada_at = new Date().toISOString()
  const { error } = await sb.from('publicaciones').update(campos).eq('id', id)
  if (error) throw new Error(error.message)
}

/** Igual a `borrarPublicacion()` de index.html:3924-3930. */
export async function borrarPublicacion(id: string): Promise<void> {
  const { error } = await sb.from('publicaciones').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/** Igual a `subirMediaPublicacion()` de index.html:3831-3854. */
export async function subirMediaPublicacion(orgId: string, file: File): Promise<MediaItem> {
  if (file.size > MB25) throw new Error(`Pesa ${(file.size / 1048576).toFixed(1)} MB. El máximo son 25 MB.`)
  const ruta = `${orgId}/pub-${Date.now()}.${extensionDe(file.name)}`
  const { error } = await sb.storage.from('publicaciones').upload(ruta, file, { contentType: file.type, upsert: false })
  if (error) throw new Error('No se pudo subir: ' + error.message)
  const { data: pub } = sb.storage.from('publicaciones').getPublicUrl(ruta)
  return { tipo: file.type.startsWith('video/') ? 'video' : 'imagen', url: pub?.publicUrl || '', ruta }
}

/** La ficha del profesional vinculado a la sesión (el médico la puede leer: es de su clínica). */
export async function cargarProfesional(id: string): Promise<Professional | null> {
  const { data, error } = await sb.from('professionals').select('*').eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  return (data as Professional | null) || null
}

/**
 * El médico guarda lo suyo del perfil público (`mi_perfil_publico_guardar`):
 * solo las claves que se mandan; precio, directorio, registro y sedes siguen
 * siendo de la clínica. La base valida largos y que las fotos sean nuestras.
 */
export async function guardarMiPerfilPublico(cambios: {
  bio?: string | null
  anios_experiencia?: number | null
  idiomas?: string[]
  formacion?: Formacion[]
  experiencia?: Experiencia[]
  foto_url?: string | null
  galeria?: MediaItem[]
}): Promise<void> {
  const { data, error } = await sb.rpc('mi_perfil_publico_guardar', { p: cambios as unknown as Json })
  if (error) throw new Error(error.message)
  const r = data as { ok?: boolean; error?: string } | null
  if (!r?.ok) throw new Error(r?.error || 'No se pudo guardar')
}

/** Borra un archivo ya sacado de la galería. Si falla queda huérfano, que es menos grave que una ficha apuntando a la nada. */
export function borrarArchivoGaleria(ruta: string): void {
  if (ruta) void sb.storage.from('publicaciones').remove([ruta])
}
