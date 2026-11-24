<script setup lang="ts">
/**
 * "Metas" — igual a `loadMetas()`/`saveMeta()` de index.html:10436-10456.
 * Igual que el original, la meta se guarda en este navegador
 * (`localStorage`, clave `meta_atendidas_<org>`), no en la base: cada equipo
 * ve la meta que se cargó en su propia computadora.
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { useEstadoStaff } from '../../../core/estado'
import { cargarEstadosCitas } from '../api'
import { useAdministracion } from '../composables/useAdministracion'
import BarraProgreso from './BarraProgreso.vue'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { desde, hasta, versionRango } = useAdministracion()
const { orgId } = useEstadoStaff()
const { toast } = useNotify()
const atendidas = ref(0)
const cargando = ref(true)
const clave = computed(() => 'meta_atendidas_' + (orgId.value || ''))

function leerMeta(): number {
  try {
    return parseInt(localStorage.getItem(clave.value) || '0', 10) || 0
  } catch {
    return 0
  }
}
const meta = ref(leerMeta())
const metaInput = ref(meta.value ? String(meta.value) : '')

async function cargar(): Promise<void> {
  cargando.value = true
  try {
    atendidas.value = (await cargarEstadosCitas({ desde: desde.value, hasta: hasta.value })).filter((a) => a.status === 'atendida').length
  } catch {
    atendidas.value = 0
  } finally {
    cargando.value = false
  }
}

function guardarMeta(): void {
  const v = parseInt(metaInput.value || '0', 10) || 0
  try {
    localStorage.setItem(clave.value, String(v))
  } catch {
    toast('No se pudo guardar la meta en este navegador', 'err')
    return
  }
  meta.value = v
  toast('Meta guardada', 'ok')
}

onMounted(cargar)
watch(versionRango, cargar)
</script>

<template>
  <NotaAyuda class="u-mb-14">
    Definí una <b>meta de atenciones</b> para el período y seguí el avance. La meta queda guardada en este navegador.
  </NotaAyuda>
  <div class="card">
    <div class="card-h">Meta de atenciones del período</div>
    <div class="card-c">
      <div class="field meta-campo"><label for="meta-goal">Meta (cantidad de atenciones)</label><input id="meta-goal" v-model="metaInput" type="number" min="0" placeholder="Ej: 500" /></div>
      <button class="btn btn-primary" @click="guardarMeta">Guardar meta</button>
      <div class="meta-barra">
        <div v-if="cargando" class="doc-empty">Cargando…</div>
        <BarraProgreso v-else-if="meta" :label="`Atendidas (${atendidas} de ${meta})`" :n="atendidas" :total="meta" :color="atendidas >= meta ? 'var(--c-green)' : 'var(--primary)'" />
        <div v-else class="doc-empty">Poné una meta arriba para ver el avance.</div>
      </div>
      <div v-if="meta && atendidas >= meta" class="note note-ok u-mt-10">¡Meta alcanzada!</div>
    </div>
  </div>
</template>

<style scoped>
.meta-campo{max-width:260px}
.meta-barra{margin-top:16px}
</style>
