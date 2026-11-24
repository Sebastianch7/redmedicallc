import { ref } from 'vue'
import { sb } from './supabase'

/**
 * "Seguridad · Doble factor" (menú de la barra superior) — igual a
 * `openSecurity()`/`startMfaEnroll()`/`confirmMfaEnroll()`/`removeMfa()` de
 * index.html:1885-2230. Distinto de la verificación al iniciar sesión
 * (`useArranque.ts`, igual a `showMfaVerify()`): esto es la pantalla para
 * activar/desactivar el segundo factor, no para pasarlo.
 */
const abierto = ref(false)
const cargando = ref(false)
const activo = ref(false)
const factorId = ref<string | null>(null)
const enrolando = ref(false)
const comenzando = ref(false)
const qr = ref('')
const secreto = ref('')
const enrollFactorId = ref<string | null>(null)
const codigo = ref('')
const error = ref('')
const guardando = ref(false)

export function useSeguridad() {
  async function abrir(): Promise<void> {
    abierto.value = true
    cargando.value = true
    enrolando.value = false
    codigo.value = ''
    error.value = ''
    try {
      const { data } = await sb.auth.mfa.listFactors()
      const totp = data?.totp?.find((f) => f.status === 'verified')
      activo.value = !!totp
      factorId.value = totp?.id || null
    } catch {
      activo.value = false
      factorId.value = null
    }
    cargando.value = false
  }

  function cerrar(): void {
    abierto.value = false
  }

  async function comenzar(): Promise<void> {
    comenzando.value = true
    error.value = ''
    const { data, error: err } = await sb.auth.mfa.enroll({ factorType: 'totp' })
    comenzando.value = false
    if (err) {
      error.value = 'No se pudo iniciar: ' + err.message
      return
    }
    enrollFactorId.value = data.id
    qr.value = data.totp.qr_code
    secreto.value = data.totp.secret
    codigo.value = ''
    enrolando.value = true
  }

  async function confirmar(): Promise<{ ok: boolean }> {
    const code = codigo.value.replace(/\D/g, '')
    if (code.length < 6) {
      error.value = 'Poné los 6 dígitos.'
      return { ok: false }
    }
    if (!enrollFactorId.value) return { ok: false }
    guardando.value = true
    error.value = ''
    try {
      const { data: ch, error: chErr } = await sb.auth.mfa.challenge({ factorId: enrollFactorId.value })
      if (chErr) throw chErr
      const { error: vErr } = await sb.auth.mfa.verify({ factorId: enrollFactorId.value, challengeId: ch.id, code })
      guardando.value = false
      if (vErr) {
        error.value = 'Código incorrecto. Usá el código actual de la app.'
        return { ok: false }
      }
      activo.value = true
      factorId.value = enrollFactorId.value
      enrolando.value = false
      return { ok: true }
    } catch (e) {
      guardando.value = false
      error.value = e instanceof Error ? e.message : 'Error.'
      return { ok: false }
    }
  }

  /** `null` = el usuario canceló el `confirm()`, no hay nada que avisar. */
  async function desactivar(): Promise<{ ok: boolean; error?: string } | null> {
    if (!factorId.value) return null
    if (!confirm('¿Desactivar el doble factor? Tu cuenta quedará solo con contraseña.')) return null
    const { error: err } = await sb.auth.mfa.unenroll({ factorId: factorId.value })
    if (err) return { ok: false, error: 'No se pudo desactivar: ' + err.message }
    activo.value = false
    factorId.value = null
    return { ok: true }
  }

  return { abierto, cargando, activo, enrolando, comenzando, qr, secreto, codigo, error, guardando, abrir, cerrar, comenzar, confirmar, desactivar }
}
