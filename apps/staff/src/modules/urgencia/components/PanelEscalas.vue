<script setup lang="ts">
/**
 * Escalas de enfermería (Downton/Braden) — igual a `loadScales()`/
 * `openScaleModal()`/`scalePreview()`/`saveScale()` de index.html:7672-7714.
 */
import { computed, onMounted, ref, watch } from 'vue'
import { Modal, useNotify } from '@redmedica/ui-kit'
import { fmtDate } from '@redmedica/date-utils'
import type { Encuentro } from '@redmedica/domain-encuentro'
import { useEscalas } from '../composables/useEscalas'
import { SCALE_INFO } from '../constants'
import { escalasVigentes } from '../helpers'
import type { TipoEscala } from '../types'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const props = defineProps<{ enc: Encuentro }>()
const { escalas, cargar, guardar } = useEscalas()
const { toast } = useNotify()

onMounted(() => cargar(props.enc))
watch(
  () => props.enc.id,
  () => cargar(props.enc)
)

const vigentes = computed(() => escalasVigentes(escalas.value))

const escalaAbierta = ref<TipoEscala | null>(null)
const puntaje = ref('')
const notas = ref('')

const previa = computed(() => {
  if (!escalaAbierta.value) return null
  const v = parseFloat(puntaje.value)
  if (Number.isNaN(v)) return null
  return SCALE_INFO[escalaAbierta.value].risk(v)
})

function abrir(escala: TipoEscala): void {
  escalaAbierta.value = escala
  puntaje.value = ''
  notas.value = ''
}

function cerrar(): void {
  escalaAbierta.value = null
}

async function onGuardar(): Promise<void> {
  if (!escalaAbierta.value) return
  const score = puntaje.value === '' ? null : parseFloat(puntaje.value)
  const r = await guardar(props.enc, escalaAbierta.value, score, notas.value)
  if (!r.ok) {
    toast(r.error || 'No se pudo registrar', 'err')
    return
  }
  toast('Escala registrada', 'ok')
  cerrar()
}
</script>

<template>
  <div>
    <div class="scales-grid">
      <div v-for="k in (Object.keys(SCALE_INFO) as TipoEscala[])" :key="k" class="scale-card">
        <div class="scale-name">{{ k === 'downton' ? 'J.H. Downton' : 'Braden' }}</div>
        <template v-if="vigentes[k]">
          <div class="scale-val">{{ vigentes[k]!.score }}</div>
          <div class="scale-risk" :style="{ color: SCALE_INFO[k].risk(Number(vigentes[k]!.score)).c }">{{ SCALE_INFO[k].risk(Number(vigentes[k]!.score)).t }}</div>
          <div class="scale-date">{{ fmtDate(vigentes[k]!.measured_at) }}</div>
        </template>
        <template v-else>
          <div class="scale-val u-tenue">—</div>
          <div class="scale-risk u-suave">Sin registro</div>
        </template>
      </div>
    </div>
    <div class="p-add u-gap-6">
      <button class="btn esc-btn" @click="abrir('downton')">+ Downton (caídas)</button>
      <button class="btn esc-btn" @click="abrir('braden')">+ Braden (UPP)</button>
    </div>

    <Modal :open="escalaAbierta !== null" :title="escalaAbierta ? SCALE_INFO[escalaAbierta].label : ''" @update:open="cerrar">
      <template v-if="escalaAbierta">
        <NotaAyuda class="u-mb-12">Ingresá el puntaje total de la escala. El sistema clasifica el riesgo automáticamente.</NotaAyuda>
        <div class="field"><label>Puntaje total (0 a {{ SCALE_INFO[escalaAbierta].max }})</label><input v-model="puntaje" type="number" min="0" :max="SCALE_INFO[escalaAbierta].max" /></div>
        <div class="esc-previa">
          <span v-if="previa" :style="{ color: previa.c }">{{ previa.t }}</span>
        </div>
        <div class="field"><label>Observaciones (opcional)</label><input v-model="notas" /></div>
      </template>
      <template #footer>
        <div class="spacer"></div>
        <button class="btn btn-ghost" @click="cerrar">Cancelar</button>
        <button class="btn btn-primary" @click="onGuardar">Guardar</button>
      </template>
    </Modal>
  </div>
</template>

<style scoped>
.esc-btn{padding:5px 10px}
.esc-previa{font-weight:700;min-height:20px;margin:-4px 0 8px}
</style>
