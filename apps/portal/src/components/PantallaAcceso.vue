<script setup lang="ts">
/** Igual a portal.html:536-583 (markup) + :678-715 (lógica). */
import { ref } from 'vue'
import { BrandLogo, Turnstile } from '@redmedica/ui-kit'
import { TURNSTILE_SITE_KEY } from '@redmedica/supabase-client'
import { useArranque } from '../core/useArranque'
import { useMarca } from '../core/useMarca'

const { mensajeAcceso, entrar, crearCuenta, recuperar } = useArranque()
const { marca } = useMarca()

const modo = ref<'entrar' | 'crear'>('entrar')

const eMail = ref('')
const ePass = ref('')
const cNombre = ref('')
const cMail = ref('')
const cPass = ref('')

// Un solo captcha para las tres acciones; cada token sirve una vez, así que se
// pide otro después de cada intento. Sin clave configurada va undefined.
const captcha = ref<string | null>(null)
const turnstile = ref<InstanceType<typeof Turnstile> | null>(null)
function tokenCaptcha(): string | null | undefined {
  return TURNSTILE_SITE_KEY ? captcha.value : undefined
}
function nuevoCaptcha(): void {
  if (captcha.value) turnstile.value?.reiniciar()
}

function modoAcceso(m: 'entrar' | 'crear'): void {
  modo.value = m
  mensajeAcceso.value = null
}

async function onEntrar(): Promise<void> {
  await entrar(eMail.value, ePass.value, tokenCaptcha())
  nuevoCaptcha()
}

async function onCrear(): Promise<void> {
  const ok = await crearCuenta(cNombre.value, cMail.value, cPass.value, tokenCaptcha())
  nuevoCaptcha()
  if (ok) modoAcceso('entrar')
}

async function onRecuperar(): Promise<void> {
  await recuperar(eMail.value, tokenCaptcha())
  nuevoCaptcha()
}
</script>

<template>
  <div id="acceso">
    <div class="acc">
      <div v-if="marca" class="marca marca-clinica">
        <img v-if="marca.logo_url" :src="marca.logo_url" :alt="marca.nombre" />
        <h1>{{ marca.nombre }}</h1>
        <p v-if="marca.direccion || marca.telefono">{{ [marca.direccion, marca.telefono].filter(Boolean).join(' · ') }}</p>
        <p>Tus resultados, recetas y horas, en tu teléfono</p>
      </div>
      <div v-else class="marca">
        <h1><BrandLogo variante="principal" :alto="100" /></h1>
        <p>Tu salud, en tu teléfono</p>
      </div>

      <div class="tabs2">
        <button :class="{ on: modo === 'entrar' }" @click="modoAcceso('entrar')">Entrar</button>
        <button :class="{ on: modo === 'crear' }" @click="modoAcceso('crear')">Crear cuenta</button>
      </div>

      <div v-if="mensajeAcceso" class="aviso" :class="mensajeAcceso.tipo">{{ mensajeAcceso.texto }}</div>

      <form v-show="modo === 'entrar'" @submit.prevent="onEntrar">
        <div class="campo">
          <label>Correo electrónico</label>
          <input v-model="eMail" type="email" required autocomplete="email" inputmode="email" placeholder="tu@correo.com" />
        </div>
        <div class="campo">
          <label>Contraseña</label>
          <input v-model="ePass" type="password" required autocomplete="current-password" />
        </div>
        <button class="btn btn-full" type="submit">Entrar</button>
        <p class="centro mt-100">
          <button type="button" class="btn-sm acceso-recuperar" @click="onRecuperar">
            ¿Olvidaste tu contraseña?
          </button>
        </p>
      </form>

      <form v-show="modo === 'crear'" @submit.prevent="onCrear">
        <div class="campo">
          <label>Nombre completo</label>
          <input v-model="cNombre" type="text" required placeholder="Como figura en tu documento" />
        </div>
        <div class="campo">
          <label>Correo electrónico</label>
          <input v-model="cMail" type="email" required autocomplete="email" inputmode="email" />
        </div>
        <div class="campo">
          <label>Contraseña</label>
          <input v-model="cPass" type="password" required minlength="8" autocomplete="new-password" />
          <small class="acceso-nota">Mínimo 8 caracteres.</small>
        </div>
        <button class="btn btn-full" type="submit">Crear mi cuenta</button>
      </form>

      <Turnstile ref="turnstile" v-model="captcha" :sitekey="TURNSTILE_SITE_KEY" />

      <p class="acceso-legal">
        Tu información clínica es privada. Cada clínica autoriza por separado el acceso a tu ficha.
      </p>
    </div>
  </div>
</template>

<style scoped>
.marca-clinica img {
  max-height: 90px;
  max-width: 240px;
  object-fit: contain;
  display: block;
  margin: 0 auto 10px;
}
.marca-clinica h1 {
  font-size: 1.6rem;
  margin: 0 0 4px;
}
.acceso-recuperar{color:var(--azul);font-weight:650}
.acceso-nota{color:var(--gris-2);font-size:.76rem}
.acceso-legal{font-size:.74rem;color:var(--gris-2);text-align:center;margin-top:1.3rem;line-height:1.45}
</style>
