<script setup lang="ts">
/**
 * Captcha de Cloudflare Turnstile para las pantallas de acceso. Supabase Auth
 * lo valida en el servidor (Authentication → Attack Protection): con la
 * protección activa, login, registro y recuperar contraseña sin token se
 * rechazan aunque se llame directo a la API. Google reCAPTCHA no sirve para
 * esto: Supabase solo acepta Turnstile o hCaptcha.
 *
 * El token sale por `v-model` (null mientras no hay uno válido). Cada token
 * se usa una sola vez: después de cada llamada a `sb.auth.*` hay que llamar a
 * `reiniciar()` (expuesto con ref) para pedir otro.
 *
 * Sin `sitekey` no muestra nada y el token queda en null: en desarrollo, o
 * mientras la protección no esté activa en Supabase, todo sigue andando.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'

interface TurnstileApi {
  render(el: HTMLElement, opciones: Record<string, unknown>): string
  reset(id: string): void
  remove(id: string): void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const props = defineProps<{ sitekey?: string }>()
const token = defineModel<string | null>({ default: null })

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let cargaScript: Promise<TurnstileApi> | null = null

function cargarTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  cargaScript ??= new Promise((ok, mal) => {
    const s = document.createElement('script')
    s.src = SCRIPT
    s.async = true
    s.onload = () => (window.turnstile ? ok(window.turnstile) : mal(new Error('Turnstile no cargó')))
    s.onerror = () => {
      cargaScript = null
      mal(new Error('Turnstile no cargó'))
    }
    document.head.appendChild(s)
  })
  return cargaScript
}

const caja = ref<HTMLElement | null>(null)
const fallo = ref(false)
let widget: string | null = null
let api: TurnstileApi | null = null

onMounted(async () => {
  if (!props.sitekey || !caja.value) return
  try {
    api = await cargarTurnstile()
  } catch {
    fallo.value = true
    return
  }
  if (!caja.value) return // se desmontó mientras cargaba
  widget = api.render(caja.value, {
    sitekey: props.sitekey,
    language: 'es',
    // Solo se ve si Cloudflare necesita que la persona toque algo.
    appearance: 'interaction-only',
    callback: (t: string) => {
      fallo.value = false
      token.value = t
    },
    'expired-callback': () => (token.value = null),
    'error-callback': () => {
      token.value = null
      fallo.value = true
    },
  })
})

onBeforeUnmount(() => {
  if (api && widget) api.remove(widget)
})

function reiniciar(): void {
  token.value = null
  if (api && widget) api.reset(widget)
}

defineExpose({ reiniciar })
</script>

<template>
  <div v-if="sitekey" class="turnstile">
    <div ref="caja"></div>
    <p v-if="fallo" class="turnstile-fallo">
      No pudimos comprobar que no sos un robot. Revisá la conexión y recargá la página.
    </p>
  </div>
</template>

<style scoped>
.turnstile {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 0.6rem 0;
}
.turnstile-fallo {
  font-size: 0.78rem;
  color: var(--rojo, #b42318);
  text-align: center;
  margin: 0.4rem 0 0;
}
</style>
