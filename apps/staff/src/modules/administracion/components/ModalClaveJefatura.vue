<script setup lang="ts">
/** "Panel administrativo" — igual al modal de `openAdminModule()` de index.html:9075-9091. */
import { Modal } from '@redmedica/ui-kit'
import { useClaveJefatura } from '../composables/useClaveJefatura'

const { modalAbierto, clave, error, verificando, cerrar, verificar } = useClaveJefatura()

function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'Enter') verificar()
}
</script>

<template>
  <Modal :open="modalAbierto" title="Panel administrativo" @update:open="cerrar">
    <p class="auth-desc">Clave de jefatura.</p>
    <div v-if="error" class="note note-err u-mb-10">{{ error }}</div>
    <div class="field"><label>Clave</label><input v-model="clave" type="password" autocomplete="off" @keydown="onKeydown" /></div>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrar">Cancelar</button>
      <button class="btn btn-primary" :disabled="verificando" @click="verificar">{{ verificando ? 'Verificando…' : 'Entrar' }}</button>
    </template>
  </Modal>
</template>
