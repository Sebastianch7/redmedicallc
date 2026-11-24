import { useEstadoStaff } from './estado'

/**
 * Qué puede ver y hacer la persona — desde 2026-10-05 sale de los **permisos
 * de su rol en la base** (`mis_permisos()`, cargados al entrar en
 * `useArranque.cargarPermisos()`), no de una tabla fija por nombre de rol.
 * Cada clínica crea y edita sus roles en Usuarios y permisos → Roles.
 * Ver supabase/_respaldo_roles/2026-10-05/ (catálogo en `catalogo.py`).
 *
 * Esto solo oculta/muestra partes de la UI: la seguridad real la hace la base
 * con el mismo permiso (`tiene_permiso()` en las políticas RLS y funciones).
 * Reemplaza a `ROLE_ACCESS`/`ADM_TABS`/`isAdminStaff()`/`esClinicoUI()`/
 * `puedeDecidirPagos()`/`puedeVerCobros()`, que decidían por nombre de rol.
 */

/** Áreas del menú — su permiso tiene la misma clave, salvo los dos de borrado (ver `can()`). */
export interface AccesoPorArea {
  agenda?: 1
  agendamiento?: 1
  urgencia?: 1
  hospitalizacion?: 1
  administracion?: 1
  control?: 1
  prof?: 1
  clinic?: 1
  users?: 1
  pacientes?: 1
  /** Borrar registros clínicos (consultas, urgencias, cirugías). */
  eliminar?: 1
  /** Borrar pacientes y profesionales. */
  eliminarAdmin?: 1
  /** Carga masiva de resultados de examen (`modules/resultados`). */
  resultados?: 1
}

/** ¿El rol de la persona tiene este permiso? */
export function tienePermiso(p: string): boolean {
  return useEstadoStaff().permisos.value.has(p)
}

export function can(area: keyof AccesoPorArea): boolean {
  if (area === 'eliminar') return tienePermiso('clinico_eliminar')
  if (area === 'eliminarAdmin') return tienePermiso('pacientes_eliminar')
  return tienePermiso(area)
}

/** Pestañas de Administración que la persona puede ver (ids de `ADM_TAB_DEFS`). */
export function admTabsPermitidas(): string[] {
  if (!can('administracion')) return []
  return [...useEstadoStaff().permisos.value].filter((p) => p.startsWith('adm_')).map((p) => p.slice(4))
}

export function puedeVerTab(t: string): boolean {
  return can('administracion') && tienePermiso('adm_' + t)
}

/** Nombres de respaldo para los 9 roles predefinidos, si todavía no se cargaron los de la clínica. */
export const ROLE_LABELS: Record<string, string> = {
  admin: 'Dirección / Administración',
  medico: 'Médico',
  enfermeria: 'Enfermería',
  kinesiologia: 'Kinesiología',
  laboratorio: 'Laboratorio',
  imagenologia: 'Imagenología',
  secretaria: 'Secretaria / Recepción',
  caja: 'Caja',
  tens: 'TENS',
}

/** Nombre visible de un rol de la clínica (los creados por la clínica tienen el que le pusieron). */
export function nombreRol(clave: string | null | undefined): string {
  if (!clave) return ''
  return useEstadoStaff().nombresRol.value[clave] || ROLE_LABELS[clave] || clave
}
