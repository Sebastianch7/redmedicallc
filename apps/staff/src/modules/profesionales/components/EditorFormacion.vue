<script setup lang="ts">
/**
 * Lista editable de estudios. La usan el perfil público que edita la clínica
 * (`BloquePerfilPublico`) y el que edita el propio médico (`ModalMiPerfilPublico`).
 */
import { Icon } from '@redmedica/ui-kit'
import type { Formacion } from '../types'

const lista = defineModel<Formacion[]>({ required: true })

function agregar(): void {
  lista.value.push({ titulo: '', institucion: '', anio: '' })
}
function quitar(i: number): void {
  lista.value.splice(i, 1)
}
</script>

<template>
  <div>
    <div class="section-label u-mt-4">Estudios y formación</div>
    <div class="ef-ayuda">
      Título de grado, posgrados, especializaciones. Es lo primero que mira un paciente que no lo conoce.
    </div>
    <div v-if="!lista.length" class="ef-vacio">Todavía no hay estudios cargados.</div>
    <div v-for="(f, i) in lista" :key="i" class="ef-fila">
      <div class="field ef-campo">
        <label :class="{ 'sr-only': i > 0 }">Título</label>
        <input v-model="f.titulo" maxlength="200" placeholder="Médico Cirujano" />
      </div>
      <div class="field ef-campo">
        <label :class="{ 'sr-only': i > 0 }">Institución</label>
        <input v-model="f.institucion" maxlength="200" placeholder="Universidad de Chile" />
      </div>
      <div class="field ef-anio">
        <label :class="{ 'sr-only': i > 0 }">Año</label>
        <input v-model="f.anio" maxlength="20" placeholder="2011" />
      </div>
      <button class="btn btn-ghost ef-quitar" title="Quitar" aria-label="Quitar estudio" @click="quitar(i)">
        <Icon name="cerrar" />
      </button>
    </div>
    <button class="btn btn-ghost u-mt-6" @click="agregar">+ Agregar estudio</button>
  </div>
</template>

<style scoped>
.ef-ayuda{font-size:12px;color:var(--ink-soft);margin:-4px 0 8px}
.ef-vacio{font-size:12.5px;color:var(--ink-soft);padding:8px 0}
.ef-fila{display:flex;gap:8px;align-items:flex-end;margin-bottom:8px}
.ef-campo{flex:2;margin:0}
.ef-anio{flex:0 0 80px;margin:0}
.ef-quitar{flex:none;padding:8px 10px}
</style>
