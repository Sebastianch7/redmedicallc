<script setup lang="ts">
/**
 * Igual a `vistaClinicas()` de portal.html:2705-2720. Sin RPC propio — lee
 * `E.clinicas`, ya cargado por `portal_me` en `core/useArranque.ts`. El
 * selector para cambiar de clínica activa vive en la barra superior de
 * `App.vue` (`onCambiarClinica`), no acá: en el original tampoco hay forma
 * de cambiar de clínica desde esta lista, solo desde `<select id="selClinica">`.
 */
import Icon from '../../../core/Icon.vue'
import { ir, useEstadoPortal } from '../../../core/estado'

const { clinicas } = useEstadoPortal()

function etiqueta(estado: string): string {
  return estado === 'activo' ? 'Autorizada' : estado === 'pendiente' ? 'Esperando' : 'Revocada'
}
function clase(estado: string): string {
  return estado === 'activo' ? 'ok' : estado === 'pendiente' ? 'esp' : 'no'
}
</script>

<template>
  <button class="btn btn-fant btn-sm mb-85" @click="ir('inicio')">‹ Volver</button>
  <div class="card">
    <h3><Icon name="clinica" :size="18" className="sm" /> Mis clínicas <span class="n">{{ clinicas.length }}</span></h3>
    <p class="clinicas-intro">
      Cada clínica guarda tu información por separado y autoriza tu acceso por su cuenta. Ninguna ve lo que registró
      la otra.
    </p>
    <div v-for="c in clinicas" :key="c.ficha_id" class="item">
      <div class="cab">
        <strong>{{ c.clinica }}</strong>
        <span class="et2" :class="clase(c.estado)">{{ etiqueta(c.estado) }}</span>
        <span class="fecha">{{ c.ciudad || '' }}</span>
      </div>
      <p>{{ c.historial_completo ? 'Historial completo habilitado.' : 'Ves solo el último año.' }}</p>
    </div>
    <button class="btn btn-full btn-sm mt-80" @click="ir('permisos')">
      <Icon name="escudo" :size="18" className="sm" /> Ver y retirar permisos
    </button>
  </div>
</template>

<style scoped>
.clinicas-intro{font-size:.85rem;color:var(--gris);margin-bottom:.7rem}
</style>
