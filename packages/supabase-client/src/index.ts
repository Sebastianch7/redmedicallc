import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@redmedica/supabase-types'

/**
 * Único lugar de verdad para las credenciales de Supabase del proyecto.
 * Reemplaza la duplicación de SUPABASE_URL/SUPABASE_KEY que hoy vive
 * copiada en los 4 HTML legacy (index.html, portal.html, medicos.html,
 * verificar.html). Son claves públicas/anon por diseño — la seguridad
 * real la da RLS en Supabase, no el secreto de esta constante.
 *
 * Ajustable por entorno vía `VITE_SUPABASE_URL`/`VITE_SUPABASE_KEY` (.env,
 * o build args de Docker — ver docker/Dockerfile) sin tocar código: útil
 * para correr la misma imagen contra otro proyecto de Supabase (staging,
 * u otra clínica el día que se distribuya empaquetado). Si no se define
 * nada, usa estos valores tal cual — no rompe lo que ya funciona hoy.
 */
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://esdmwtxjvgmlnfszupuh.supabase.co'
export const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_dfa8_Zb-oD_wju6uBIwp4w_VZNBTaCQ'

/**
 * Dónde vive el portal del paciente, para los enlaces "Entrar", "Crear
 * cuenta", "Agendar cita" del directorio y "Ir a la app" del staff. Por
 * defecto `portal.html`, relativo: así funcionaba en el sistema anterior,
 * con los 4 HTML servidos juntos en el mismo dominio. Cuando cada app vive
 * en su propio sitio (Docker: directorio en :8083, portal en :8082) hay que
 * pasar la URL completa con `VITE_PORTAL_URL` — si no, `portal.html`
 * apunta al propio sitio y el enlace no lleva a ningún lado.
 */
export const PORTAL_URL: string = import.meta.env.VITE_PORTAL_URL || 'portal.html'

/**
 * Dónde vive la plataforma del personal (registro de clínicas incluido), para
 * "Quiero sumar mi clínica" del directorio e "Ir a la plataforma" del portal.
 * Mismo criterio que `PORTAL_URL`: por defecto `index.html` relativo (sistema
 * anterior); en Docker, la URL completa con `VITE_STAFF_URL`.
 */
export const STAFF_URL: string = import.meta.env.VITE_STAFF_URL || 'index.html'

/**
 * Dónde vive el directorio público, que además sirve la documentación de la
 * API para terceros (`api-docs/`). Mismo criterio que `PORTAL_URL`: por
 * defecto `medicos.html` relativo; en Docker, la URL completa con `VITE_DIRECTORIO_URL`.
 */
export const DIRECTORIO_URL: string = import.meta.env.VITE_DIRECTORIO_URL || 'medicos.html'

export interface CreateSupabaseClientOptions {
  /** false para páginas públicas sin sesión propia (directorio, verificar) */
  persistSession?: boolean
}

/**
 * Crea el cliente Supabase de una app, con su propio storageKey para que
 * la sesión de staff y la de paciente no se pisen en el mismo navegador.
 */
export function createSupabaseClient(
  storageKey: string,
  options: CreateSupabaseClientOptions = {}
): SupabaseClient<Database> {
  return createClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
      storageKey,
      ...(options.persistSession === false ? { persistSession: false } : {}),
    },
  })
}

/**
 * Clave pública (site key) de Cloudflare Turnstile, el captcha de las pantallas
 * de acceso. Vacía = sin captcha (desarrollo, o mientras la protección no esté
 * activa en Supabase → Authentication → Attack Protection). La clave secreta
 * va solo en ese panel de Supabase, nunca acá.
 */
export const TURNSTILE_SITE_KEY: string = import.meta.env.VITE_TURNSTILE_SITE_KEY || ''
