<script setup lang="ts">
/**
 * Primer ingreso de una cuenta creada por Dirección: la contraseña temporal
 * que llegó por correo se cambia antes de entrar (ver `cambiarClaveInicial()`
 * en `core/useArranque.ts`).
 */
import { ref } from 'vue'
import { BrandLogo } from '@redmedica/ui-kit'
import { useArranque } from '../core/useArranque'

const { correoSesion, claveError, claveGuardando, cambiarClaveInicial, salirDeTodo } = useArranque()
const clave = ref('')
const repetida = ref('')

function guardar(): void {
  void cambiarClaveInicial(clave.value, repetida.value)
}
</script>

<template>
  <div id="auth">
    <div class="auth-right pcc-der">
      <div class="auth-card">
        <div class="brand brand-logo-bloque">
          <BrandLogo :alto="33" />
          <div class="brand-sub">software de gestión clínica</div>
        </div>

        <h1 class="auth-title">Elegí tu contraseña</h1>
        <p class="auth-desc">
          Entraste con la contraseña temporal que te llegó por correo<template v-if="correoSesion"> ({{ correoSesion }})</template>. Antes de seguir, elegí una propia.
        </p>

        <div class="field">
          <label for="cc-clave">Contraseña nueva</label>
          <input id="cc-clave" v-model="clave" type="password" autocomplete="new-password" placeholder="Al menos 8 caracteres" autofocus />
        </div>
        <div class="field">
          <label for="cc-repetida">Repetila</label>
          <input id="cc-repetida" v-model="repetida" type="password" autocomplete="new-password" @keydown.enter="guardar" />
        </div>
        <div v-if="claveError" class="note note-err">{{ claveError }}</div>

        <div class="pcc-acciones">
          <button class="btn btn-ghost" @click="salirDeTodo">Salir</button>
          <button class="btn btn-primary u-flex-1" :disabled="claveGuardando" @click="guardar">{{ claveGuardando ? 'Guardando…' : 'Guardar y entrar' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Sin efecto real, igual que el style en línea que reemplaza: `.auth-right{flex:1 1 100% !important}`
   de style.css ya le ganaba. Se deja sin !important a propósito para que siga perdiendo. */
.pcc-der{flex:1}
.pcc-acciones{display:flex;gap:9px;margin-top:14px}
</style>
