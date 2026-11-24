<script setup lang="ts">
/** Igual a `openSecurity()`/`startMfaEnroll()`/`confirmMfaEnroll()`/`removeMfa()` de index.html:1885-2230. */
import { Modal, useNotify } from '@redmedica/ui-kit'
import { useSeguridad } from '../core/useSeguridad'

const { abierto, cargando, activo, enrolando, comenzando, qr, secreto, codigo, error, guardando, cerrar, comenzar, confirmar, desactivar } = useSeguridad()
const { toast } = useNotify()

async function onConfirmar(): Promise<void> {
  const r = await confirmar()
  if (r.ok) toast('Doble factor activado', 'ok')
}

async function onDesactivar(): Promise<void> {
  const r = await desactivar()
  if (!r) return
  if (!r.ok) {
    toast(r.error || 'No se pudo desactivar', 'err')
    return
  }
  toast('Doble factor desactivado', 'ok')
}
</script>

<template>
  <Modal :open="abierto" title="Seguridad · Doble factor" @update:open="cerrar">
    <div v-if="cargando" class="center-load"><div class="spin"></div></div>
    <template v-else>
      <template v-if="activo">
        <div class="note note-ok"><b>✓ Verificación en dos pasos activada.</b><br />Cada vez que entrás, se te pide un código de tu app.</div>
        <button class="btn btn-danger u-mt-12" @click="onDesactivar">Desactivar doble factor</button>
      </template>
      <template v-else-if="!enrolando">
        <p class="u-fs-14 u-suave">
          Protegé tu cuenta con un segundo paso. Necesitás una app como <b>Google Authenticator</b>, <b>Microsoft Authenticator</b> o <b>Authy</b>.
        </p>
        <div v-if="error" class="u-peligro u-fs-13 u-mt-8">{{ error }}</div>
        <button class="btn btn-primary u-mt-12" :disabled="comenzando" @click="comenzar">{{ comenzando ? 'Generando…' : 'Comenzar' }}</button>
      </template>
      <template v-else>
        <div class="u-centro u-mt-14">
          <p class="u-fs-135 u-suave u-mb-10"><b>1.</b> Escaneá este código con tu app:</p>
          <img :src="qr" alt="Código QR" class="mseg-qr" />
          <p class="u-fs-12 u-tenue u-mt-8">
            ¿No podés escanear? Cargá esta clave a mano:<br />
            <code class="mseg-clave">{{ secreto }}</code>
          </p>
        </div>
        <div class="field mseg-campo">
          <label><b>2.</b> Ingresá el código de 6 dígitos que muestra la app</label>
          <input
            v-model="codigo"
            inputmode="numeric"
            maxlength="6"
            placeholder="000000"
            class="mseg-codigo"
            @keydown.enter="onConfirmar"
          />
        </div>
        <div v-if="error" class="mseg-error">{{ error }}</div>
        <div class="p-add">
          <button class="btn btn-primary" :disabled="guardando" @click="onConfirmar">{{ guardando ? 'Activando…' : 'Activar doble factor' }}</button>
        </div>
      </template>
    </template>
  </Modal>
</template>

<style scoped>
.mseg-qr{width:200px;height:200px;border:1px solid var(--border);border-radius:10px;background:#fff;padding:6px}
.mseg-clave{font-size:12.5px;user-select:all;background:var(--surface-2);padding:2px 6px;border-radius:4px}
.mseg-campo{margin-top:16px}
/* (0,2,0) le gana a `.field input` (0,1,1): font-size, padding y width. */
.mseg-codigo{font-size:22px;letter-spacing:7px;text-align:center;padding:10px;width:100%}
.mseg-error{color:var(--danger);font-size:13px;margin-top:6px;min-height:16px}
</style>
