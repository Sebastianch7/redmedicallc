import { ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from './supabase'
import { useEstadoPortal, type ClinicaVinculo, type Cuenta } from './estado'

export type Pantalla = 'cargando' | 'acceso' | 'vincular' | 'terminos' | 'es-personal' | 'app'

export interface Terminos {
  version: string
  aceptado?: boolean
  titulo?: string
  contenido?: string
  aceptado_at?: string
}

interface PortalMeResponse {
  es_personal_clinica?: boolean
  clinica_del_personal?: string
  cuenta?: Cuenta
  clinicas?: ClinicaVinculo[]
}

interface ReclamarResponse {
  ok: boolean
  error?: string
  clinicas_encontradas?: number
  mensaje?: string
}

interface AceptarTerminosResponse {
  ok?: boolean
  error?: string
}

const pantalla = ref<Pantalla>('cargando')
const terminos = ref<Terminos | null>(null)
const clinicaPersonal = ref<string | null>(null)
const mensajeAcceso = ref<{ tipo: 'info' | 'ok' | 'warn' | 'err'; texto: string } | null>(null)
const mensajeVincular = ref<{ tipo: 'info' | 'ok' | 'warn' | 'err'; texto: string } | null>(null)

function decirAcceso(tipo: 'info' | 'ok' | 'warn' | 'err', texto: string): void {
  mensajeAcceso.value = { tipo, texto }
}
function decirVincular(tipo: 'info' | 'ok' | 'warn' | 'err', texto: string): void {
  mensajeVincular.value = { tipo, texto }
}

/**
 * Arranque de sesión — igual a `arrancar()` de portal.html:725-756: revisa
 * la sesión, bloquea al personal de clínica que entró por la puerta del
 * paciente, exige aceptar términos vigentes antes de mostrar nada, y manda
 * a "vincular" si la cuenta todavía no tiene ninguna ficha asociada.
 */
async function arrancar(): Promise<void> {
  const {
    data: { session },
  } = await sb.auth.getSession()
  if (!session) {
    pantalla.value = 'acceso'
    return
  }

  const { cuenta, clinicas, ficha } = useEstadoPortal()

  const rMe = await resolve<PortalMeResponse>(sb.rpc('portal_me'))
  if (!rMe.ok) {
    decirAcceso('err', 'No pudimos cargar tu cuenta: ' + rMe.error.message)
    pantalla.value = 'acceso'
    return
  }
  const yo = rMe.data

  // Personal de la clínica que entró por la puerta del paciente. Antes se le
  // pedía una cédula que nunca iba a coincidir con ninguna ficha.
  if (yo.es_personal_clinica) {
    clinicaPersonal.value = yo.clinica_del_personal ?? null
    pantalla.value = 'es-personal'
    return
  }

  // Antes de mostrarle nada, tiene que saber qué hace RedMédica con sus datos.
  // Si ya lo aceptó, esto no aparece más — salvo que cambie la versión.
  const rTerminos = await resolve<Terminos>(sb.rpc('portal_terminos'))
  if (rTerminos.ok) {
    const t = rTerminos.data
    if (t && t.version && !t.aceptado) {
      terminos.value = t
      pantalla.value = 'terminos'
      return
    }
    terminos.value = t
  } // si falla, no dejamos al paciente afuera de su información

  cuenta.value = yo.cuenta ?? null
  clinicas.value = yo.clinicas || []

  if (clinicas.value.length === 0) {
    pantalla.value = 'vincular'
    return
  }

  const activas = clinicas.value.filter((c) => c.estado === 'activo')
  ficha.value = activas.length ? activas[0].ficha_id : null
  pantalla.value = 'app'
}

/**
 * `captchaToken` es el token de Turnstile (ui-kit/Turnstile.vue). Sin clave
 * configurada llega undefined y Supabase no lo exige. Con la protección
 * activa, un token null significa que el captcha todavía no terminó.
 */
const CAPTCHA_FALLO = 'No pudimos comprobar que no seas un robot. Esperá unos segundos y volvé a probar.'

function faltaCaptcha(captchaToken: string | null | undefined): boolean {
  if (captchaToken !== null) return false
  decirAcceso('warn', 'Esperá un segundo: estamos comprobando que no seas un robot.')
  return true
}

async function entrar(email: string, password: string, captchaToken?: string | null): Promise<void> {
  if (faltaCaptcha(captchaToken)) return
  decirAcceso('info', 'Entrando…')
  const { error } = await sb.auth.signInWithPassword({
    email: email.trim(),
    password,
    options: { captchaToken: captchaToken ?? undefined },
  })
  if (error) {
    decirAcceso('err', 'No pudimos entrar. Revisá el correo y la contraseña.')
    return
  }
  mensajeAcceso.value = null
  await arrancar()
}

async function crearCuenta(
  nombre: string,
  email: string,
  password: string,
  captchaToken?: string | null
): Promise<boolean> {
  if (faltaCaptcha(captchaToken)) return false
  decirAcceso('info', 'Creando tu cuenta…')
  const { error } = await sb.auth.signUp({
    email: email.trim(),
    password,
    options: { data: { full_name: nombre.trim(), account_type: 'paciente' }, captchaToken: captchaToken ?? undefined },
  })
  if (error) {
    decirAcceso('err', /captcha/i.test(error.message) ? CAPTCHA_FALLO : error.message)
    return false
  }
  decirAcceso('ok', 'Cuenta creada. Revisá tu correo para confirmarla y después entrá.')
  return true
}

async function recuperar(email: string, captchaToken?: string | null): Promise<void> {
  if (!email) {
    decirAcceso('warn', 'Escribí primero tu correo.')
    return
  }
  if (faltaCaptcha(captchaToken)) return
  const { error } = await sb.auth.resetPasswordForEmail(email, {
    redirectTo: location.href,
    captchaToken: captchaToken ?? undefined,
  })
  decirAcceso(error ? 'err' : 'ok', error ? (/captcha/i.test(error.message) ? CAPTCHA_FALLO : error.message) : 'Te mandamos un correo para restablecer la contraseña.')
}

/**
 * Cerrar sesión se pregunta: en un teléfono el botón queda al lado del
 * título y se toca sin querer. Perder la sesión por un roce es la peor
 * forma de perderla — igual a portal.html:719-722.
 */
async function salir(): Promise<void> {
  if (!confirm('¿Cerrar tu sesión? Vas a tener que entrar de nuevo con tu correo y contraseña.')) return
  await sb.auth.signOut()
  location.reload()
}

/** Para la pantalla de términos/es-personal, que reemplazan toda la vista. */
async function salirApp(): Promise<void> {
  try {
    await sb.auth.signOut()
  } catch {
    /* igual recargamos */
  }
  location.reload()
}

async function aceptarTerminos(version: string): Promise<{ ok: boolean; error?: string }> {
  const r = await resolve<AceptarTerminosResponse>(sb.rpc('portal_aceptar_terminos', { p_version: version }))
  if (!r.ok) return { ok: false, error: r.error.message }
  if (r.data && r.data.ok === false) return { ok: false, error: r.data.error }
  location.reload()
  return { ok: true }
}

/**
 * Para volver a leerlos cuando quiera, sin tener que aceptarlos de nuevo —
 * igual a `verTerminos()` de portal.html:822-836 (reusa `terminos` si ya se
 * cargó en `arrancar()`).
 */
async function obtenerTerminos(): Promise<Terminos | null> {
  if (terminos.value) return terminos.value
  const r = await resolve<Terminos>(sb.rpc('portal_terminos'))
  if (!r.ok) return null
  terminos.value = r.data
  return r.data
}

async function reclamar(documento: string, nacimiento: string): Promise<void> {
  decirVincular('info', 'Buscando…')
  const r = await resolve<ReclamarResponse>(
    sb.rpc('portal_reclamar_ficha', { p_document: documento.trim(), p_birthdate: nacimiento })
  )
  if (!r.ok) {
    decirVincular('err', r.error.message)
    return
  }
  if (!r.data.ok) {
    decirVincular('err', r.data.error ?? 'No pudimos procesar la solicitud.')
    return
  }
  if (r.data.clinicas_encontradas === 0) {
    decirVincular('warn', r.data.mensaje ?? 'No encontramos ninguna ficha con esos datos.')
    return
  }
  decirVincular('ok', r.data.mensaje ?? 'Encontramos tu ficha.')
  setTimeout(arrancar, 1400)
}

/** Estado de arranque — singleton, mismo criterio que `useEstadoPortal()`. */
export function useArranque() {
  return {
    pantalla,
    terminos,
    clinicaPersonal,
    mensajeAcceso,
    mensajeVincular,
    arrancar,
    entrar,
    crearCuenta,
    recuperar,
    salir,
    salirApp,
    aceptarTerminos,
    obtenerTerminos,
    reclamar,
  }
}
