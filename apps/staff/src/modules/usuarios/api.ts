import { SUPABASE_URL } from '@redmedica/supabase-client'
import { sb } from '../../core/supabase'
import type { Rol } from '../../core/estado'
import type { PermisoCatalogo, RolClinica } from './permisos'

export interface UsuarioOrg {
  id: string
  email: string
  full_name: string
  role: Rol | string
}

export interface CambioRegistrado {
  id: string
  created_at: string
  user_name: string | null
  action: string
  detail: string | null
}

/** Igual a `sb.rpc('org_users')` de `openUsers()`/`loadAdminUsuarios()` (index.html:8066, :9986). */
export async function cargarUsuarios(): Promise<UsuarioOrg[]> {
  const { data, error } = await sb.rpc('org_users')
  if (error) throw new Error(error.message)
  return (data as UsuarioOrg[]) || []
}

/**
 * Cambia el rol vía `set_user_role()` — no con el `update` directo a
 * `profiles` de `changeUserRole()` (index.html:10043): la función valida
 * todo del lado del servidor (solo dirección, no a sí mismo, misma clínica,
 * rol existente) y deja el cambio en la auditoría.
 */
export async function cambiarRol(userId: string, rol: Rol): Promise<{ ok: boolean; error?: string; sinCambios?: boolean }> {
  const { data, error } = await sb.rpc('set_user_role', { p_user: userId, p_role: rol })
  if (error) return { ok: false, error: error.message }
  const r = data as { ok?: boolean; error?: string; sin_cambios?: boolean } | null
  if (!r?.ok) return { ok: false, error: r?.error || 'No se pudo cambiar el rol' }
  return { ok: true, sinCambios: !!r.sin_cambios }
}

/** Igual a `guardarVerCaja()` de index.html:10032 (`set_secretaria_ve_caja`, también auditado). */
export async function guardarSecretariaVeCaja(valor: boolean): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await sb.rpc('set_secretaria_ve_caja', { p_valor: valor })
  if (error) return { ok: false, error: error.message }
  const r = data as { ok?: boolean; error?: string } | null
  if (r && r.ok === false) return { ok: false, error: r.error }
  return { ok: true }
}

/** Últimos cambios de permisos registrados en `audit_log` (solo dirección puede leerla, `audit_select`). */
export async function cargarHistorialPermisos(): Promise<CambioRegistrado[]> {
  const { data, error } = await sb
    .from('audit_log')
    .select('id,created_at,user_name,action,detail')
    .in('action', ['cambiar_rol', 'config_caja', 'aprobar_usuario', 'rechazar_solicitud', 'quitar_acceso', 'rol_crear', 'rol_guardar', 'rol_eliminar', 'vincular_ficha'])
    .order('created_at', { ascending: false })
    .limit(50)
  if (error) throw new Error(error.message)
  return (data as CambioRegistrado[]) || []
}

// Pedidos de ingreso y quitar/devolver acceso — funciones de
// `supabase/_respaldo_permisos/2026-10-04/APPLY.sql` (aplicado el 2026-10-05).

export interface SolicitudAcceso {
  id: string
  full_name: string | null
  email: string
  /** `pendiente` = pidió unirse con el código; `sin_acceso` = se le quitó el acceso. */
  estado: 'pendiente' | 'sin_acceso'
  /** Rol que pidió (pendiente) o el que tenía (sin acceso). */
  rol: string | null
  fecha: string | null
}

export async function cargarSolicitudes(): Promise<SolicitudAcceso[]> {
  const { data, error } = await sb.rpc('org_solicitudes')
  if (error) throw new Error(error.message)
  return (data as SolicitudAcceso[]) || []
}

function resultado(data: unknown, error: { message: string } | null): { ok: boolean; error?: string } {
  if (error) return { ok: false, error: error.message }
  const r = data as { ok?: boolean; error?: string } | null
  if (!r?.ok) return { ok: false, error: r?.error || 'No se pudo completar' }
  return { ok: true }
}

/** Aprueba un pedido de ingreso, o le devuelve el acceso a quien se le quitó, con el rol elegido. */
export async function aprobarUsuario(userId: string, rol: Rol): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await sb.rpc('aprobar_usuario', { p_user: userId, p_role: rol })
  return resultado(data, error)
}

export interface NuevoUsuario {
  nombre: string
  correo: string
  rol: Rol
}

export interface UsuarioCreado {
  ok: boolean
  error?: string
  /** true = la contraseña temporal salió por correo. */
  enviado?: boolean
  /** Por qué no salió el correo. */
  motivo?: string
  /** Contraseña temporal, solo cuando no se pudo mandar por correo: se muestra una vez. */
  clave?: string
}

/**
 * Dirección crea la cuenta de alguien del equipo, ya con acceso y rol. Pasa por
 * la Edge Function `crear-usuario` (crear una cuenta exige la service role):
 * genera una contraseña temporal, la manda por correo y obliga a cambiarla al
 * primer ingreso.
 */
export async function crearUsuario(u: NuevoUsuario): Promise<UsuarioCreado> {
  const {
    data: { session },
  } = await sb.auth.getSession()
  if (!session) return { ok: false, error: 'Sesión vencida. Volvé a entrar.' }
  try {
    const r = await fetch(SUPABASE_URL + '/functions/v1/crear-usuario', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
      body: JSON.stringify(u),
    })
    const d = (await r.json()) as UsuarioCreado
    return d.ok ? d : { ok: false, error: d.error || 'No se pudo crear el usuario.' }
  } catch {
    return { ok: false, error: 'No se pudo contactar el servidor. Probá de nuevo.' }
  }
}

export async function rechazarSolicitud(userId: string): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await sb.rpc('rechazar_solicitud', { p_user: userId })
  return resultado(data, error)
}

export async function quitarAcceso(userId: string, motivo: string): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await sb.rpc('quitar_acceso', { p_user: userId, p_motivo: motivo.trim() || undefined })
  return resultado(data, error)
}

export interface MiSolicitud {
  estado: 'pendiente' | 'sin_acceso'
  clinica: string | null
  rol?: string | null
}

/** Para la pantalla "sin clínica" del propio usuario. `null` si no tiene ningún pedido ni acceso quitado. */
export async function cargarMiSolicitud(): Promise<MiSolicitud | null> {
  const { data, error } = await sb.rpc('mi_solicitud')
  if (error) return null
  return (data as unknown as MiSolicitud | null) || null
}

// ---------------------------------------------------------------------------
// Roles de la clínica (supabase/_respaldo_roles/2026-10-05): listar, crear,
// guardar permisos, eliminar. Todas exigen `usuarios_gestionar` en la base.
// ---------------------------------------------------------------------------
export async function cargarRoles(): Promise<RolClinica[]> {
  const { data, error } = await sb.rpc('roles_listar')
  if (error) throw new Error(error.message)
  return (data as RolClinica[]) || []
}

export async function cargarCatalogo(): Promise<PermisoCatalogo[]> {
  const { data, error } = await sb.from('permisos').select('clave,grupo,nombre,descripcion,orden').order('orden')
  if (error) throw new Error(error.message)
  return (data as PermisoCatalogo[]) || []
}

export async function crearRol(nombre: string, copiarDe: string | null): Promise<{ ok: boolean; error?: string; clave?: string }> {
  const { data, error } = await sb.rpc('rol_crear', { p_nombre: nombre, p_copiar_de: copiarDe ?? undefined })
  if (error) return { ok: false, error: error.message }
  const r = data as { ok?: boolean; error?: string; clave?: string } | null
  if (!r?.ok) return { ok: false, error: r?.error || 'No se pudo crear el rol' }
  return { ok: true, clave: r.clave }
}

export async function guardarRol(clave: string, nombre: string, permisos: string[]): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await sb.rpc('rol_guardar', { p_clave: clave, p_nombre: nombre, p_permisos: permisos })
  return resultado(data, error)
}

export async function eliminarRol(clave: string): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await sb.rpc('rol_eliminar', { p_clave: clave })
  return resultado(data, error)
}

/** Qué ficha de profesional tiene vinculada cada cuenta (solo para la dirección). */
export async function cargarFichas(): Promise<Record<string, string | null>> {
  const { data, error } = await sb.rpc('usuarios_fichas')
  if (error) throw new Error(error.message)
  return Object.fromEntries((data || []).map((f) => [f.user_id, f.professional_id]))
}

/** La dirección asigna o corrige la ficha de una cuenta (`vincular_ficha`, queda en el historial). */
export async function vincularFicha(userId: string, profesionalId: string | null): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await sb.rpc('vincular_ficha', { p_user: userId, p_profesional: profesionalId as string })
  if (error) return { ok: false, error: error.message }
  const r = data as { ok?: boolean; error?: string } | null
  return r?.ok ? { ok: true } : { ok: false, error: r?.error || 'No se pudo vincular' }
}
