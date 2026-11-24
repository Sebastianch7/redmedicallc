/**
 * Portal con la marca del centro (ALCANCE_MVP.md cap. 4 y Prueba 2.8).
 *
 * Una clínica se reconoce por su `slug` (ej. "centro-x"), en este orden:
 *   1. ruta `/c/centro-x` (el enlace propio que la clínica comparte hoy),
 *   2. `?clinica=centro-x`,
 *   3. subdominio `centro-x.<dominio base>` — el día que haya dominio propio
 *      (cap. 9, punto 7); el mismo código, sin cambios.
 * Los datos públicos salen de `marcas_clinica` (supabase/_respaldo_marca).
 */

export interface MarcaClinica {
  organization_id: string
  slug: string
  nombre: string
  logo_url: string | null
  color: string | null
  direccion: string | null
  telefono: string | null
}

/** Subdominios que nunca son una clínica. */
const RESERVADOS = new Set(['www', 'app', 'api', 'admin', 'staff', 'portal', 'directorio', 'verificar', 'redmedica', 'localhost'])

export function slugValido(s: string): boolean {
  return /^[a-z0-9](?:-?[a-z0-9])*$/.test(s) && s.length >= 3 && s.length <= 40 && !RESERVADOS.has(s)
}

/** "Centro Médico San José" → "centro-medico-san-jose". */
export function slugDesdeNombre(nombre: string): string {
  return nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '')
}

/**
 * Slug de la clínica a partir de la dirección actual, o `null`.
 * `dominioBase` (ej. "redmedica.cl") habilita el subdominio; sin él solo se
 * usan la ruta y el parámetro.
 */
export function slugDesdeUbicacion(u: { hostname: string; pathname: string; search: string }, dominioBase?: string): string | null {
  const ruta = /(?:^|\/)c\/([a-z0-9-]+)\/?$/i.exec(u.pathname)
  if (ruta && slugValido(ruta[1].toLowerCase())) return ruta[1].toLowerCase()

  const q = new URLSearchParams(u.search).get('clinica')
  if (q && slugValido(q.trim().toLowerCase())) return q.trim().toLowerCase()

  const base = (dominioBase || '').toLowerCase().replace(/^\.+/, '')
  const host = u.hostname.toLowerCase()
  if (base && host.endsWith('.' + base)) {
    const sub = host.slice(0, -(base.length + 1))
    if (!sub.includes('.') && slugValido(sub)) return sub
  }
  return null
}

/**
 * Enlace propio de la clínica dentro de una app (`baseUrl` = dirección de esa
 * app). Si la app es un archivo (`portal.html`), una ruta no sirve: va con `?clinica=`.
 */
export function enlaceClinica(baseUrl: string, slug: string): string {
  const [sinQuery] = baseUrl.split(/[?#]/)
  if (/\.html?$/i.test(sinQuery)) return sinQuery + '?clinica=' + slug
  return sinQuery.replace(/\/+$/, '') + '/c/' + slug
}

function hexARgb(hex: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbAHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('')
}

/** Luminancia relativa WCAG. */
function luminancia([r, g, b]: [number, number, number]): number {
  const c = [r, g, b].map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}

export function contraste(a: string, b: string): number {
  const x = hexARgb(a)
  const y = hexARgb(b)
  if (!x || !y) return 1
  const [l1, l2] = [luminancia(x), luminancia(y)].sort((p, q) => q - p)
  return (l1 + 0.05) / (l2 + 0.05)
}

/**
 * Colores derivados del color de la marca: principal, oscuro (texto y hover)
 * y tinte (fondos). Si el color no deja leer texto blanco encima (contraste
 * < 4.5), se oscurece hasta que sí: la marca no puede romper la legibilidad.
 */
export function coloresMarca(hex: string | null | undefined): { principal: string; oscuro: string; tinte: string } | null {
  const rgb = hex ? hexARgb(hex) : null
  if (!rgb) return null
  let [r, g, b] = rgb
  let principal = rgbAHex(r, g, b)
  for (let i = 0; i < 20 && contraste(principal, '#ffffff') < 4.5; i++) {
    r *= 0.9
    g *= 0.9
    b *= 0.9
    principal = rgbAHex(r, g, b)
  }
  const oscuro = rgbAHex(r * 0.75, g * 0.75, b * 0.75)
  const tinte = rgbAHex(r + (255 - r) * 0.88, g + (255 - g) * 0.88, b + (255 - b) * 0.88)
  return { principal, oscuro, tinte }
}

/** Lo mínimo que se usa del cliente. Se recibe como `unknown` para no tipar todo `SupabaseClient` (TS se pierde en sus genéricos). */
interface ClienteLectura {
  from(t: string): {
    select(c: string): { eq(col: string, v: string): { maybeSingle(): PromiseLike<{ data: unknown; error: unknown }> } }
  }
}

const COLUMNAS = 'organization_id,slug,nombre,logo_url,color,direccion,telefono'

/** Marca pública por slug (también sin sesión). `null` si no existe o está desactivada. */
export async function cargarMarcaPorSlug(cliente: unknown, slug: string): Promise<MarcaClinica | null> {
  const sb = cliente as ClienteLectura
  const { data, error } = await sb.from('marcas_clinica').select(COLUMNAS).eq('slug', slug).maybeSingle()
  return error ? null : ((data as MarcaClinica | null) ?? null)
}

/** Marca de una clínica por su id (la del staff que inició sesión). */
export async function cargarMarcaPorOrg(cliente: unknown, orgId: string): Promise<MarcaClinica | null> {
  const sb = cliente as ClienteLectura
  const { data, error } = await sb.from('marcas_clinica').select(COLUMNAS).eq('organization_id', orgId).maybeSingle()
  return error ? null : ((data as MarcaClinica | null) ?? null)
}

/**
 * Pinta la app con el color de la marca (tokens --primary / --primary-dark /
 * --primary-tint, que usan staff y portal) y pone el nombre en la pestaña.
 * Con `null` vuelve a los colores de siempre.
 */
export function aplicarMarca(doc: Document, marca: MarcaClinica | null, titulo: { conMarca: string; original: string }): void {
  const raiz = doc.documentElement.style
  const c = coloresMarca(marca?.color)
  if (c) {
    raiz.setProperty('--primary', c.principal)
    raiz.setProperty('--primary-dark', c.oscuro)
    raiz.setProperty('--primary-tint', c.tinte)
  } else {
    raiz.removeProperty('--primary')
    raiz.removeProperty('--primary-dark')
    raiz.removeProperty('--primary-tint')
  }
  doc.title = marca ? `${marca.nombre} · ${titulo.conMarca}` : titulo.original
}
