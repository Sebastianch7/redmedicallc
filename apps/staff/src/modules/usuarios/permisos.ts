/**
 * Roles y permisos de la clínica — desde 2026-10-05 vienen de la base
 * (`roles_listar()` y la tabla `permisos`), no de una lista fija. Ver
 * supabase/_respaldo_roles/2026-10-05/ (catálogo en `catalogo.py`).
 */
export interface PermisoCatalogo {
  clave: string
  grupo: 'pantalla' | 'administracion' | 'datos'
  nombre: string
  descripcion: string
  orden: number
}

export interface RolClinica {
  clave: string
  nombre: string
  predefinido: boolean
  orden: number
  /** Personas activas de la clínica con este rol. */
  personas: number
  permisos: string[]
}

export interface GrupoPermisos {
  grupo: PermisoCatalogo['grupo']
  titulo: string
  descripcion: string
  permisos: PermisoCatalogo[]
}

export const GRUPOS: Array<Omit<GrupoPermisos, 'permisos'>> = [
  { grupo: 'pantalla', titulo: 'Pantallas', descripcion: 'Qué secciones del menú ve el rol.' },
  { grupo: 'administracion', titulo: 'Pestañas de Administración', descripcion: 'Dentro de Administración, qué pestañas ve. Hace falta además la pantalla "Administración".' },
  {
    grupo: 'datos',
    titulo: 'Lo controla el sistema',
    descripcion: 'Estas reglas las aplica el servidor: aunque alguien intente saltarse la pantalla, el sistema no le muestra ni le deja guardar esos datos.',
  },
]

/** El catálogo en sus tres grupos, en el orden del catálogo. */
export function agruparCatalogo(catalogo: PermisoCatalogo[], filtro = ''): GrupoPermisos[] {
  const q = filtro.trim().toLowerCase()
  return GRUPOS.map((g) => ({
    ...g,
    permisos: catalogo
      .filter((p) => p.grupo === g.grupo && (!q || (p.nombre + ' ' + p.descripcion).toLowerCase().includes(q)))
      .sort((a, b) => a.orden - b.orden),
  })).filter((g) => g.permisos.length)
}

/** Permiso que da control total sobre el personal: asignar un rol que lo tiene pide confirmación aparte. */
export const PERMISO_GESTION = 'usuarios_gestionar'

export function daControlTotal(rol: Pick<RolClinica, 'permisos'> | undefined): boolean {
  return !!rol?.permisos.includes(PERMISO_GESTION)
}

/** Cambios entre dos listas de permisos (para el resumen antes de guardar). */
export function diferencias(antes: string[], despues: string[]): { agregados: string[]; quitados: string[] } {
  const a = new Set(antes)
  const d = new Set(despues)
  return { agregados: [...d].filter((x) => !a.has(x)), quitados: [...a].filter((x) => !d.has(x)) }
}
