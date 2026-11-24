<script setup lang="ts">
/**
 * Experiencia laboral, como en LinkedIn: cargo, lugar, fechas y qué hacía.
 * Va en el mismo orden en que se muestra en el perfil (el más reciente arriba).
 */
import { Icon } from '@redmedica/ui-kit'
import type { Experiencia } from '../types'

const lista = defineModel<Experiencia[]>({ required: true })

function agregar(): void {
  lista.value.unshift({ cargo: '', lugar: '', lugar_fisico: '', tipo: '', desde: '', hasta: '', detalle: '' })
}
function quitar(i: number): void {
  lista.value.splice(i, 1)
}
function mover(i: number, d: -1 | 1): void {
  const j = i + d
  if (j < 0 || j >= lista.value.length) return
  const [x] = lista.value.splice(i, 1)
  lista.value.splice(j, 0, x)
}
</script>

<template>
  <div>
    <div class="section-label u-mt-22">Experiencia laboral</div>
    <div class="ee-ayuda">
      Dónde trabajó y qué hacía, del más reciente al más antiguo. Es lo que diferencia un perfil vivo de una ficha.
    </div>
    <div v-if="!lista.length" class="ee-vacio">Todavía no hay experiencia cargada.</div>
    <div v-for="(x, i) in lista" :key="i" class="exp-item">
      <div class="row-2">
        <div class="field"><label>Cargo</label><input v-model="x.cargo" maxlength="200" placeholder="Médico de urgencias" /></div>
        <div class="field"><label>Lugar</label><input v-model="x.lugar" maxlength="200" placeholder="Hospital Carlos Van Buren" /></div>
      </div>
      <div class="row-2">
        <div class="field"><label>Ciudad y modalidad</label><input v-model="x.lugar_fisico" maxlength="200" placeholder="Valparaíso · Presencial" /></div>
        <div class="field"><label>Jornada</label><input v-model="x.tipo" maxlength="60" placeholder="Jornada completa" /></div>
      </div>
      <div class="row-2">
        <div class="field"><label>Desde</label><input v-model="x.desde" maxlength="30" placeholder="mar 2019" /></div>
        <div class="field"><label>Hasta</label><input v-model="x.hasta" maxlength="30" placeholder="Actualidad" /></div>
      </div>
      <div class="field">
        <label>Qué hacía (opcional)</label>
        <textarea v-model="x.detalle" rows="2" maxlength="600" placeholder="Una o dos frases."></textarea>
      </div>
      <div class="ee-acciones">
        <button class="btn btn-ghost btn-quick" :disabled="i === 0" title="Subir" @click="mover(i, -1)">↑</button>
        <button class="btn btn-ghost btn-quick" :disabled="i === lista.length - 1" title="Bajar" @click="mover(i, 1)">↓</button>
        <button class="btn btn-ghost btn-quick" @click="quitar(i)"><Icon name="cerrar" :size="14" /> Quitar</button>
      </div>
    </div>
    <button class="btn btn-ghost u-mt-6" @click="agregar">+ Agregar cargo</button>
  </div>
</template>

<style scoped>
.ee-ayuda{font-size:12px;color:var(--ink-soft);margin:-4px 0 8px}
.ee-vacio{font-size:12.5px;color:var(--ink-soft);padding:8px 0}
.ee-acciones{display:flex;gap:6px;justify-content:flex-end}
.exp-item {
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  margin-bottom: 10px;
}
</style>
