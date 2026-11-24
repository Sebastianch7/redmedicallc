import { ref } from 'vue'
import { resolve } from '@redmedica/data-access'
import { SUPABASE_URL } from '@redmedica/supabase-client'
import { sb } from './supabase'
import { useEstadoStaff, type OrganizationInfo, type Rol } from './estado'
import type { PaisInfo } from './pais'

export type Pantalla = 'cargando' | 'acceso' | 'mfa' | 'cambiar-clave' | 'sin-clinica' | 'app'

interface PerfilConOrg {
  organization_id: string | null
  role: Rol | null
  full_name: string | null
  document: string | null
  specialty: string | null
  license: string | null
  professional_id: string | null
  organizations: OrganizationInfo | null
}

const pantalla = ref<Pantalla>('cargando')
const mensajeAcceso = ref<{ tipo: 'info' | 'err'; texto: string } | null>(null)
const esPacienteEnPuertaEquivocada = ref(false)
const correoSesion = ref('')
const mfaCodigo = ref('')
const mfaError = ref('')
const mfaVerificando = ref(false)
const claveError = ref('')
const claveGuardando = ref(false)

function decir(tipo: 'info' | 'err', texto: string): void {
  mensajeAcceso.value = { tipo, texto }
}

/** Igual a `traducirError()` de index.html:1858-1864. */
function traducirError(m: string): string {
  if (/Invalid login/i.test(m)) return 'Correo o contraseña incorrectos.'
  if (/already registered|already been/i.test(m)) return 'Ese correo ya tiene una cuenta. Iniciá sesión.'
  if (/at least 6/i.test(m)) return 'La contraseña debe tener al menos 6 caracteres.'
  if (/email address .* is invalid|invalid email/i.test(m)) return 'Ese correo no es válido. Revisalo.'
  if (/rate limit|too many/i.test(m)) return 'Demasiados intentos seguidos. Esperá unos minutos y volvé a probar.'
  if (/weak|easy to guess|pwned|leaked/i.test(m)) return 'Esa contraseña es muy fácil de adivinar o apareció en filtraciones de datos. Elegí otra.'
  if (/Email.*confirm/i.test(m)) return 'Confirmá tu correo antes de entrar.'
  if (/captcha/i.test(m)) return 'No pudimos comprobar que no seas un robot. Esperá unos segundos y volvé a probar.'
  return m
}

/**
 * Permisos del rol de la persona y nombres de los roles de su clínica
 * (supabase/_respaldo_roles/2026-10-05). Si falla, queda sin permisos: la app
 * muestra menos, nunca más (la base igual rechazaría lo que no corresponde).
 */
export async function cargarPermisos(): Promise<void> {
  const { permisos, nombresRol } = useEstadoStaff()
  const [p, r] = await Promise.all([sb.rpc('mis_permisos'), sb.from('roles').select('clave,nombre')])
  permisos.value = new Set(p.error ? [] : ((p.data as string[] | null) ?? []))
  nombresRol.value = Object.fromEntries(((r.data as Array<{ clave: string; nombre: string }> | null) ?? []).map((x) => [x.clave, x.nombre]))
}

/**
 * País de la clínica (`core/pais.ts`), aparte del perfil a propósito: si
 * `countries` no se puede leer, la persona entra igual y queda el país por
 * defecto (antes de 2026-10-06 la tabla no tenía permiso de lectura para
 * `authenticated`, y meterla en el embed del perfil bloqueaba el ingreso).
 */
async function cargarPais(): Promise<void> {
  const { org } = useEstadoStaff()
  const code = org.value?.country_code
  if (!code) return
  const { data, error } = await sb.from('countries').select('code,name,phone_prefix,doc_label,doc_hint').eq('code', code).maybeSingle()
  if (!error && data && org.value) org.value = { ...org.value, countries: data as PaisInfo }
}

/** ¿Es administración de la plataforma? (supabase/_respaldo_plataforma/2026-10-06). Si falla, no. */
async function cargarAdminPlataforma(): Promise<void> {
  const { esAdminPlataforma } = useEstadoStaff()
  const { data, error } = await sb.rpc('es_admin_plataforma')
  esAdminPlataforma.value = !error && data === true
}

/**
 * Carga perfil + organización — igual a `loadProfileAndOrg()` de
 * index.html:2277-2306: el perfil se crea solo al registrarse, así que
 * reintenta una vez por si tarda.
 */
async function cargarPerfilYOrg(userId: string): Promise<boolean> {
  const { orgId, role, userName, userDoc, userSpecialty, userLicense, myProfId, org, orgName } = useEstadoStaff()

  for (let i = 0; i < 2; i++) {
    const r = await resolve<PerfilConOrg>(
      sb
        .from('profiles')
        .select(
          'organization_id, role, full_name, document, specialty, license, professional_id, organizations(name,address,phone,rif,join_code,secretaria_ve_caja,usd_rate,country_code)'
        )
        .eq('id', userId)
        .maybeSingle()
    )
    if (r.ok && r.data && r.data.organization_id) {
      const data = r.data
      orgId.value = data.organization_id
      // Sin rol no se asume ninguno: los permisos vienen de la base (`mis_permisos()`).
      role.value = data.role || null
      userName.value = data.full_name || correoSesion.value
      userDoc.value = data.document || ''
      userSpecialty.value = data.specialty || ''
      userLicense.value = data.license || ''
      myProfId.value = data.professional_id || null
      org.value = data.organizations || { name: 'Mi clínica' }
      orgName.value = org.value.name || 'Mi clínica'
      await Promise.all([cargarPermisos(), cargarPais()])
      return true
    }
    if (!r.ok && i === 1) return false
    await new Promise((res) => setTimeout(res, 500))
  }
  return false
}

/**
 * Igual a `routeBySession()`/`arrancar()` de index.html:1869-1886. Sin
 * clínica no hay HIS — puede ser una cuenta de paciente que entró por la
 * puerta equivocada, o alguien todavía no agregado a ninguna clínica.
 */
async function arrancar(): Promise<void> {
  const {
    data: { session },
  } = await sb.auth.getSession()

  if (!session?.user) {
    pantalla.value = 'acceso'
    return
  }

  // Verificación en dos pasos — igual a index.html:1830-1834: si la cuenta
  // tiene 2FA y la sesión todavía no lo pasó (aal1 → aal2 pendiente), no se
  // carga el perfil ni se entra a la app.
  try {
    const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel()
    if (aal && aal.currentLevel === 'aal1' && aal.nextLevel === 'aal2') {
      pantalla.value = 'mfa'
      return
    }
  } catch {
    // Igual al original: si falla la consulta de AAL, no bloquea.
  }

  correoSesion.value = session.user.email || ''

  // Cuenta creada por Dirección (Edge Function `crear-usuario`): entra con una
  // contraseña temporal y no pasa hasta elegir una nueva. La marca vive en
  // app_metadata, que solo la service role escribe (`cambiar-clave-inicial`).
  if (session.user.app_metadata?.debe_cambiar_clave === true) {
    pantalla.value = 'cambiar-clave'
    return
  }

  const { user } = useEstadoStaff()
  user.value = { id: session.user.id, email: session.user.email }

  const [ok] = await Promise.all([cargarPerfilYOrg(session.user.id), cargarAdminPlataforma()])
  // La administración de RedMédica no necesita pertenecer a una clínica: entra solo a Plataforma.
  // (Antes caía en "sin clínica" y nadie podía llegar a Plataforma.)
  if (!ok && useEstadoStaff().esAdminPlataforma.value) {
    useEstadoStaff().orgName.value = 'Administración de RedMédica'
    useEstadoStaff().userName.value = correoSesion.value
    pantalla.value = 'app'
    return
  }
  if (!ok) {
    // Puede ser una cuenta de paciente que entró por la puerta del personal.
    try {
      const { data } = await sb.from('patient_accounts').select('full_name').limit(1)
      esPacienteEnPuertaEquivocada.value = Boolean(data && data.length)
    } catch {
      esPacienteEnPuertaEquivocada.value = false
    }
    pantalla.value = 'sin-clinica'
    return
  }
  pantalla.value = 'app'
}

/**
 * `captchaToken` es el token de Turnstile (ui-kit/Turnstile.vue). Sin clave
 * configurada llega undefined y Supabase no lo exige. Con la protección
 * activa, un token null significa que el captcha todavía no terminó.
 */
function faltaCaptcha(captchaToken: string | null | undefined): boolean {
  if (captchaToken !== null) return false
  decir('info', 'Esperá un segundo: estamos comprobando que no seas un robot.')
  return true
}

async function entrar(email: string, password: string, captchaToken?: string | null): Promise<void> {
  if (!email || !password) {
    decir('err', 'Escribí correo y contraseña.')
    return
  }
  if (faltaCaptcha(captchaToken)) return
  decir('info', 'Entrando…')
  const { error } = await sb.auth.signInWithPassword({ email, password, options: { captchaToken: captchaToken ?? undefined } })
  if (error) {
    decir('err', traducirError(error.message))
    return
  }
  mensajeAcceso.value = null
  await arrancar()
}

export interface DatosRegistro {
  modo: 'crear' | 'unirse'
  nombre: string
  email: string
  password: string
  clinica: string
  codigo: string
}

/**
 * Igual a `su-btn.onclick` de index.html:1784-1806. Los metadatos van a
 * `handle_new_user()` en la base: con código, la persona queda pendiente
 * hasta que Dirección le dé acceso (supabase/_respaldo_permisos/2026-10-04);
 * sin código, crea su clínica y queda como dirección. Devuelve `true` si la
 * cuenta se creó (con o sin sesión).
 */
async function registrar(d: DatosRegistro, captchaToken?: string | null): Promise<boolean> {
  const email = d.email.trim()
  if (!email || !d.password) {
    decir('err', 'Completá el correo y la contraseña.')
    return false
  }
  if (d.password.length < 6) {
    decir('err', 'La contraseña debe tener al menos 6 caracteres.')
    return false
  }
  let meta: Record<string, string>
  if (d.modo === 'unirse') {
    const code = d.codigo.trim()
    if (!code) {
      decir('err', 'Escribí el código de la clínica.')
      return false
    }
    // El rol lo elige la dirección al dar acceso (los roles son de cada clínica): no se pide al registrarse.
    meta = { join_code: code, full_name: d.nombre.trim() }
  } else {
    const clinic = d.clinica.trim()
    if (!clinic) {
      decir('err', 'Escribí el nombre de la clínica.')
      return false
    }
    meta = { clinic_name: clinic, full_name: d.nombre.trim() }
  }
  if (faltaCaptcha(captchaToken)) return false
  decir('info', 'Creando tu cuenta…')
  const { data, error } = await sb.auth.signUp({
    email,
    password: d.password,
    options: { data: meta, captchaToken: captchaToken ?? undefined },
  })
  if (error) {
    decir('err', traducirError(error.message))
    return false
  }
  if (data.session) {
    // Entra directo: onAuthStateChange (App.vue) llama a arrancar().
    mensajeAcceso.value = null
    return true
  }
  decir('info', 'Cuenta creada. Te enviamos un correo para confirmarla; confirmalo y luego iniciá sesión.')
  return true
}

/** Igual a `submitMfaVerify()` de index.html:1862-1878. */
async function verificarMfa(): Promise<void> {
  const code = mfaCodigo.value.replace(/\D/g, '')
  if (code.length < 6) {
    mfaError.value = 'Poné los 6 dígitos.'
    return
  }
  mfaVerificando.value = true
  mfaError.value = ''
  try {
    const { data: factors } = await sb.auth.mfa.listFactors()
    const totp = factors?.totp?.[0]
    if (!totp) {
      mfaError.value = 'No se encontró tu método 2FA.'
      return
    }
    const { data: ch, error: chErr } = await sb.auth.mfa.challenge({ factorId: totp.id })
    if (chErr) throw chErr
    const { error } = await sb.auth.mfa.verify({ factorId: totp.id, challengeId: ch.id, code })
    if (error) {
      mfaError.value = 'Código incorrecto. Probá de nuevo.'
      return
    }
    mfaCodigo.value = ''
    await arrancar()
  } catch (e) {
    mfaError.value = e instanceof Error ? e.message : 'Error al verificar.'
  } finally {
    mfaVerificando.value = false
  }
}

/** Primer ingreso: cambia la contraseña temporal y quita la marca, después sigue el arranque normal. */
async function cambiarClaveInicial(clave: string, repetida: string): Promise<void> {
  claveError.value = ''
  if (clave.length < 8) return void (claveError.value = 'La contraseña tiene que tener al menos 8 caracteres.')
  if (clave !== repetida) return void (claveError.value = 'Las dos contraseñas no coinciden.')
  claveGuardando.value = true
  try {
    const {
      data: { session },
    } = await sb.auth.getSession()
    if (!session) throw new Error('Sesión vencida. Volvé a entrar.')
    const r = await fetch(SUPABASE_URL + '/functions/v1/cambiar-clave-inicial', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
      body: JSON.stringify({ clave }),
    })
    const d = (await r.json()) as { ok?: boolean; error?: string }
    if (!d.ok) throw new Error(d.error || 'No se pudo cambiar la contraseña.')
    // La sesión nueva trae app_metadata sin la marca.
    await sb.auth.refreshSession()
    await arrancar()
  } catch (e) {
    claveError.value = e instanceof Error ? e.message : 'No se pudo cambiar la contraseña.'
  } finally {
    claveGuardando.value = false
  }
}

/** Igual a `mfaCancel()` de index.html:1881-1882: sale sin pasar el segundo factor. */
async function cancelarMfa(): Promise<void> {
  mfaCodigo.value = ''
  mfaError.value = ''
  await sb.auth.signOut()
}

/** Igual a index.html:1853-1856. */
async function salir(): Promise<void> {
  if (!confirm('¿Cerrar tu sesión? Vas a tener que entrar de nuevo.')) return
  await sb.auth.signOut()
  location.reload()
}

/** Para la pantalla "sin clínica" (index.html:2342-2346). */
async function salirDeTodo(): Promise<void> {
  try {
    await sb.auth.signOut()
  } catch {
    /* igual recargamos */
  }
  location.reload()
}

/** Estado de arranque — singleton, mismo criterio que `apps/portal`. */
export function useArranque() {
  return {
    pantalla,
    mensajeAcceso,
    esPacienteEnPuertaEquivocada,
    correoSesion,
    mfaCodigo,
    mfaError,
    mfaVerificando,
    claveError,
    claveGuardando,
    cambiarClaveInicial,
    arrancar,
    entrar,
    registrar,
    salir,
    salirDeTodo,
    verificarMfa,
    cancelarMfa,
  }
}
