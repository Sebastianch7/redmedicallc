<script setup lang="ts">
import { ref } from 'vue'
import { BrandLogo } from '@redmedica/ui-kit'
import { useVerificarCertificado } from './composables/useVerificarCertificado'

const folio = ref('')
const codigo = ref('')
const { cargando, resultado, verificar } = useVerificarCertificado()

async function onSubmit() {
  const f = folio.value.trim()
  const c = codigo.value.trim()
  if (!f || !c) return
  await verificar(f, c)
}
</script>

<template>
  <div class="hoja">
    <div class="marca"><BrandLogo :alto="36" /></div>
    <div class="bajada">Verificación de certificados</div>

    <div class="tarjeta">
      <h1>¿Este certificado es auténtico?</h1>
      <p class="nota">
        Escribí el número de folio y el código que figuran impresos en el certificado. Vas a ver
        quién lo firmó, cuándo y si sigue vigente. <b>No se muestra el diagnóstico</b>: quien
        verifica no tiene por qué enterarse de qué tiene la persona.
      </p>

      <form autocomplete="off" @submit.prevent="onSubmit">
        <label for="folio">Número de folio</label>
        <input id="folio" v-model="folio" placeholder="2026-00004" required />
        <div class="pista">Está arriba del certificado, con el año adelante.</div>

        <label for="codigo">Código de verificación</label>
        <input id="codigo" v-model="codigo" placeholder="A1B2C3D4" maxlength="12" required />
        <div class="pista">Ocho caracteres, al pie del documento.</div>

        <button type="submit" class="btn btn-primary" :disabled="cargando">
          {{ cargando ? 'Verificando…' : 'Verificar' }}
        </button>
      </form>

      <div v-if="resultado" class="res v" :class="resultado.estado">
        <h2>{{ resultado.titulo }}</h2>
        <div v-for="fila in resultado.filas" :key="fila.label" class="fila">
          <span>{{ fila.label }}</span>
          <span>{{ fila.valor }}</span>
        </div>
        <p v-if="resultado.aviso" style="margin: 12px 0 0; font-size: 14px">{{ resultado.aviso }}</p>
      </div>
    </div>

    <div class="pie">
      Si el certificado no aparece, revisá que el folio y el código estén bien copiados.<br />
      Ante cualquier duda, comunicate con la institución que lo emitió.
    </div>
  </div>
</template>
