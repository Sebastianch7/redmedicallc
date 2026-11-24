<script setup lang="ts">
/**
 * Igual a index.html:1277-1335 (markup) + :1757-1806 (lógica): "Iniciar
 * sesión" y "Crear cuenta" (crear clínica / unirse con código, T5.1).
 */
import { reactive, ref } from 'vue'
import { BrandLogo, Turnstile } from '@redmedica/ui-kit'
import { TURNSTILE_SITE_KEY } from '@redmedica/supabase-client'
import { useArranque } from '../core/useArranque'
import { useMarca } from '../core/useMarca'

const { mensajeAcceso, entrar, registrar } = useArranque()
// Con el enlace propio de una clínica (/c/<slug>) se ve su marca, no la de RedMédica (Prueba 2.8).
const { marca } = useMarca()

// "?registro=crear" / "?registro=unirse" abre directo "Crear cuenta" (lo usa "Quiero sumar mi clínica" del directorio).
const registroPedido = new URLSearchParams(window.location.search).get('registro')
const vista = ref<'login' | 'signup'>(registroPedido === 'crear' || registroPedido === 'unirse' ? 'signup' : 'login')
const email = ref('')
const pass = ref('')
const enviando = ref(false)

const su = reactive({ modo: (registroPedido === 'unirse' ? 'unirse' : 'crear') as 'crear' | 'unirse', clinica: '', codigo: '', nombre: '', email: '', password: '' })

// Un solo captcha para entrar y registrarse; cada token sirve una vez, así que
// se pide otro después de cada intento. Sin clave configurada va undefined.
const captcha = ref<string | null>(null)
const turnstile = ref<InstanceType<typeof Turnstile> | null>(null)
function tokenCaptcha(): string | null | undefined {
  return TURNSTILE_SITE_KEY ? captcha.value : undefined
}
function nuevoCaptcha(): void {
  if (captcha.value) turnstile.value?.reiniciar()
}

async function onEntrar(): Promise<void> {
  await entrar(email.value.trim(), pass.value, tokenCaptcha())
  nuevoCaptcha()
}

function irA(v: 'login' | 'signup'): void {
  vista.value = v
  mensajeAcceso.value = null
}

function setModo(m: 'crear' | 'unirse'): void {
  su.modo = m
  mensajeAcceso.value = null
}

async function onRegistrar(): Promise<void> {
  enviando.value = true
  const ok = await registrar({ ...su }, tokenCaptcha())
  nuevoCaptcha()
  enviando.value = false
  // Sin sesión (hay que confirmar el correo): vuelve a "Iniciar sesión" con el aviso, igual al original.
  if (ok && mensajeAcceso.value) {
    email.value = su.email.trim()
    vista.value = 'login'
  }
}
</script>

<template>
  <div id="auth">
    <div class="auth-hero">
      <div class="auth-hero-content">
        <div v-if="marca" class="ah-brand">
          <span v-if="marca.logo_url" class="ah-logo-clinica"><img :src="marca.logo_url" :alt="marca.nombre" /></span>
        </div>
        <div v-else class="ah-brand"><BrandLogo tono="blanco" :alto="36" /></div>
        <h2>{{ marca ? marca.nombre : 'El sistema que ordena tu clínica' }}</h2>
        <p v-if="marca">{{ [marca.direccion, marca.telefono].filter(Boolean).join(' · ') || 'Acceso del equipo de la clínica.' }}</p>
        <p v-else>Agenda, urgencias, hospitalización, fichas e historias clínicas — todo en un solo lugar, en la nube y en tiempo real.</p>
        <ul class="auth-feats">
          <li>
            <span class="fi"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="2.5" /><path d="M3 9h18M8 2v4M16 2v4" /></svg></span>
            Agenda y agendamiento en segundos
          </li>
          <li>
            <span class="fi"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.9" stroke-linejoin="round"><path d="M9.5 3h5v5.5H20v5h-5.5V19h-5v-5.5H4v-5h5.5z" /></svg></span>
            Urgencias y hospitalización
          </li>
          <li>
            <span class="fi"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="M9 12l2 2 4-4" /></svg></span>
            Historias seguras y auditadas
          </li>
          <li>
            <span class="fi"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V11M10 20V4M16 20v-7M21 20H3" /></svg></span>
            Métricas y KPIs de tu negocio
          </li>
        </ul>
        <div class="auth-hero-foot">Diseñado para clínicas y centros médicos.</div>
      </div>
    </div>
    <div class="auth-right">
      <div class="auth-card">
        <div v-if="marca" class="brand brand-logo-bloque">
          <img v-if="marca.logo_url" :src="marca.logo_url" :alt="marca.nombre" class="brand-logo-clinica" />
          <div>
            <div class="brand-name acc-nombre-clinica">{{ marca.nombre }}</div>
            <div class="brand-sub">acceso del equipo</div>
          </div>
        </div>
        <div v-else class="brand brand-logo-bloque">
          <BrandLogo :alto="33" />
          <div class="brand-sub">software de gestión clínica</div>
        </div>

        <div v-if="mensajeAcceso" class="note" :class="mensajeAcceso.tipo === 'err' ? 'note-err' : 'note-info'">{{ mensajeAcceso.texto }}</div>

        <form v-if="vista === 'login'" @submit.prevent="onEntrar">
          <h1 class="auth-title">Iniciar sesión</h1>
          <p class="auth-desc">Entrá con tu correo y contraseña.</p>
          <div class="field"><label>Correo</label><input v-model="email" type="email" autocomplete="email" placeholder="tu@correo.com" /></div>
          <div class="field"><label>Contraseña</label><input v-model="pass" type="password" autocomplete="current-password" placeholder="••••••••" /></div>
          <button id="li-btn" class="btn btn-primary" type="submit">Entrar</button>
          <div class="auth-switch">¿No tenés cuenta? <a @click="irA('signup')">Creá tu clínica</a></div>
        </form>

        <form v-else @submit.prevent="onRegistrar">
          <h1 class="auth-title">Crear cuenta</h1>
          <div class="join-toggle">
            <button type="button" class="jt-btn" :class="{ active: su.modo === 'crear' }" @click="setModo('crear')">Crear clínica</button>
            <button type="button" class="jt-btn" :class="{ active: su.modo === 'unirse' }" @click="setModo('unirse')">Unirme a una clínica</button>
          </div>
          <template v-if="su.modo === 'crear'">
            <p class="auth-desc">Creás tu clínica y quedás como administrador.</p>
            <div class="field"><label for="su-clinic">Nombre de la clínica</label><input id="su-clinic" v-model="su.clinica" type="text" placeholder="Ej: Centro Médico San Rafael" /></div>
          </template>
          <template v-else>
            <p class="auth-desc">Pedile el código de la clínica al administrador. Cuando te registres, la dirección de la clínica te da acceso y elige tu rol.</p>
            <div class="field"><label for="su-code">Código de la clínica</label><input id="su-code" v-model="su.codigo" type="text" placeholder="Ej: A1B2C3D4" autocomplete="off" /></div>
          </template>
          <div class="field"><label for="su-name">Tu nombre</label><input id="su-name" v-model="su.nombre" type="text" placeholder="Nombre Apellido" autocomplete="name" /></div>
          <div class="field"><label for="su-email">Correo</label><input id="su-email" v-model="su.email" type="email" autocomplete="email" placeholder="tu@correo.com" /></div>
          <div class="field"><label for="su-pass">Contraseña</label><input id="su-pass" v-model="su.password" type="password" autocomplete="new-password" placeholder="Mínimo 6 caracteres" /></div>
          <button class="btn btn-primary" type="submit" :disabled="enviando">{{ enviando ? 'Creando…' : 'Crear cuenta' }}</button>
          <div class="auth-switch">¿Ya tenés cuenta? <a @click="irA('login')">Iniciá sesión</a></div>
        </form>

        <Turnstile ref="turnstile" v-model="captcha" :sitekey="TURNSTILE_SITE_KEY" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.ah-logo-clinica {
  display: inline-flex;
  background: #fff;
  border-radius: 12px;
  padding: 10px 14px;
}
.ah-logo-clinica img {
  height: 48px;
  max-width: 220px;
  object-fit: contain;
}
/* (0,2,0) le gana a `.brand-name` (0,1,0) en font-size. */
.acc-nombre-clinica{font-size:20px}
</style>
