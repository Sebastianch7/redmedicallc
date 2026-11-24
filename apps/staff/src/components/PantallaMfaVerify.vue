<script setup lang="ts">
/** Igual a `showMfaVerify()`/`submitMfaVerify()`/`mfaCancel()` de index.html:1846-1882. */
import { BrandLogo } from '@redmedica/ui-kit'
import { useArranque } from '../core/useArranque'

const { mfaCodigo, mfaError, mfaVerificando, verificarMfa, cancelarMfa } = useArranque()

function onInput(e: Event): void {
  mfaCodigo.value = (e.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 6)
}
</script>

<template>
  <div id="auth">
    <div class="auth-right mfa-der">
      <div class="auth-card">
        <div class="brand brand-logo-bloque">
          <BrandLogo :alto="33" />
          <div class="brand-sub">software de gestión clínica</div>
        </div>

        <h1 class="auth-title">Verificación en dos pasos</h1>
        <p class="auth-desc">Ingresá el código de 6 dígitos de tu app (Google Authenticator, Authy, etc.).</p>

        <div class="field">
          <input
            :value="mfaCodigo"
            inputmode="numeric"
            maxlength="6"
            placeholder="000000"
            class="mfa-codigo"
            autofocus
            @input="onInput"
            @keydown.enter="verificarMfa"
          />
        </div>
        <div v-if="mfaError" class="note note-err">{{ mfaError }}</div>

        <div class="mfa-acciones">
          <button class="btn btn-ghost" @click="cancelarMfa">Salir</button>
          <button class="btn btn-primary u-flex-1" :disabled="mfaVerificando" @click="verificarMfa">{{ mfaVerificando ? 'Verificando…' : 'Verificar' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Sin efecto real, igual que el style en línea que reemplaza: `.auth-right{flex:1 1 100% !important}`
   de style.css ya le ganaba. Se deja sin !important a propósito para que siga perdiendo. */
.mfa-der{flex:1}
/* (0,2,0) le gana a `.field input` (0,1,1) en font-size y padding. */
.mfa-codigo{font-size:26px;letter-spacing:9px;text-align:center;padding:12px}
.mfa-acciones{display:flex;gap:9px;margin-top:14px}
</style>
