<script setup lang="ts">
/**
 * Igual a `cargarSedes()`/`pintarSedes()`/`agregarSede()`/`editarSede()`/
 * `quitarSede()`/`guardarSedes()` de index.html:4013-4111. Se edita en
 * memoria y se guarda junto con el resto del perfil (mismo botón Guardar del
 * modal padre) — expone `guardar()` para que ese botón la incluya.
 */
import { onMounted, reactive, ref } from 'vue'
import * as api from '../api'
import type { Sede } from '../types'

const props = defineProps<{ profId: string; orgId: string }>()

const sedes = reactive<Sede[]>([])
const bajaIds = ref<string[]>([])
const cargando = ref(true)

onMounted(async () => {
  const cargadas = await api.cargarSedes(props.profId)
  sedes.push(...cargadas)
  cargando.value = false
})

function agregarSede(): void {
  sedes.push({ nombre: '', direccion: '', ciudad: '', telefono: '', mapa_url: '', es_online: false, precio: '' })
}

function quitarSede(i: number): void {
  const s = sedes[i]
  if (!s) return
  if (s.id && !confirm('¿Quitar esta dirección del perfil público?')) return
  if (s.id) bajaIds.value.push(s.id)
  sedes.splice(i, 1)
}

async function guardar(): Promise<void> {
  await api.guardarSedes(props.orgId, props.profId, sedes, bajaIds.value)
  bajaIds.value = []
}

defineExpose({ guardar })
</script>

<template>
  <div>
    <div v-if="cargando" class="u-fs-125 u-suave">Cargando…</div>
    <div v-else-if="!sedes.length" class="note note-info u-m-0 u-fs-125">
      Sin direcciones propias cargadas. El paciente va a ver la dirección de la clínica, y la teleconsulta si atiende por videollamada.
    </div>
    <div
      v-for="(s, i) in sedes"
      v-else
      :key="i"
      class="sede-tarjeta"
    >
      <div class="sede-cabecera">
        <b class="u-fs-13 u-flex-1">Dirección {{ i + 1 }}</b>
        <button class="btn btn-ghost sede-quitar" @click="quitarSede(i)">Quitar</button>
      </div>
      <div class="row-2">
        <div class="field"><label>Nombre del lugar</label><input v-model="s.nombre" placeholder="Consultorio Dr. Pérez" /></div>
        <div class="field"><label>Ciudad</label><input v-model="s.ciudad" placeholder="Caracas" /></div>
      </div>
      <div class="field">
        <label>Dirección</label>
        <input v-model="s.direccion" placeholder="Av. Libertador, Torre Médica, piso 6, consultorio 62" />
      </div>
      <div class="row-2">
        <div class="field"><label>Teléfono para pedir hora</label><input v-model="s.telefono" placeholder="0212-555-0000" /></div>
        <div class="field"><label>Precio en esta sede</label><input v-model="s.precio" type="number" step="0.01" min="0" /></div>
      </div>
      <div class="field u-mb-8">
        <label>Enlace al mapa (opcional)</label>
        <input v-model="s.mapa_url" placeholder="https://maps.google.com/?q=..." />
      </div>
      <label class="check-row">
        <input v-model="s.es_online" type="checkbox" />
        <span>Es la atención online (videollamada)</span>
      </label>
    </div>
    <button class="btn btn-ghost u-mt-6" @click="agregarSede">+ Agregar dirección</button>
  </div>
</template>

<style scoped>
.sede-tarjeta{border:1px solid var(--border);border-radius:var(--radius-sm);padding:12px;margin-bottom:9px}
.sede-cabecera{display:flex;gap:8px;align-items:center;margin-bottom:9px}
.sede-quitar{padding:4px 10px;font-size:12px}
</style>
