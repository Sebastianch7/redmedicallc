<script setup lang="ts">
/**
 * "Categorizador" (triage de enfermería/TENS) — igual al pane
 * `erpane-categorizador` de index.html:6716-6734, con `setTriage()`/
 * `saveCategorizacion()` (:6804-6828).
 */
import { computed, ref, watch } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { ESI_BTN_COLOR, ESI_LBL } from '../constants'
import { useFichaER } from '../composables/useFichaER'
import PanelVitales from './PanelVitales.vue'
import type { TriageLevel } from '../types'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const NIVELES: TriageLevel[] = [1, 2, 3, 4, 5]
const NOMBRES: Record<TriageLevel, string> = { 1: 'Reanimación', 2: 'Emergencia', 3: 'Urgencia', 4: 'Menor', 5: 'No urgente' }

const { visita, enc, elegirEsi, guardarCategorizacion } = useFichaER()
const { toast } = useNotify()

const motivo = ref(visita.value?.chief_complaint || '')
const box = ref(visita.value?.box || '')

watch(visita, (v) => {
  motivo.value = v?.chief_complaint || ''
  box.value = v?.box || ''
})

const etiquetaActual = computed(() => {
  const t = visita.value?.triage_level
  return t ? ESI_LBL[t] : null
})

async function onElegirEsi(nivel: TriageLevel): Promise<void> {
  const ok = await elegirEsi(nivel)
  if (ok) toast('Categorizado: ' + ESI_LBL[nivel], 'ok')
  else toast('No se pudo categorizar', 'err')
}

async function onGuardar(): Promise<void> {
  if (!visita.value) return
  const ok = await guardarCategorizacion(motivo.value, box.value)
  toast(ok ? '✓ Categorización guardada' : 'No se pudo guardar', ok ? 'ok' : 'err')
}
</script>

<template>
  <div class="er-pane">
    <NotaAyuda class="u-mb-12">
      <b>Categorización (enfermería/TENS):</b> al ingresar el paciente, asigná la prioridad, cargá los signos vitales y el box. Cuando el médico abra la ficha, ya va a tener todo.
    </NotaAyuda>
    <div class="ff-cols cat-cols">
      <div class="ff-col">
        <div class="panel">
          <div class="panel-h">1 · Prioridad / color (triage ESI)</div>
          <div class="panel-c">
            <div class="esi-grid">
              <button
                v-for="lv in NIVELES"
                :key="lv"
                type="button"
                class="esi-btn"
                :class="{ sel: visita?.triage_level === lv }"
                :style="{ '--e': ESI_BTN_COLOR[lv] }"
                @click="onElegirEsi(lv)"
              >
                ESI {{ lv }}<span>{{ NOMBRES[lv] }}</span>
              </button>
            </div>
            <div class="u-mt-14 u-fw6">
              <template v-if="etiquetaActual">Categoría actual: <span class="cat-actual">{{ etiquetaActual }}</span></template>
              <span v-else class="u-suave">Sin categorizar</span>
            </div>
            <div class="field u-mt-14"><label>Motivo de consulta (por qué viene)</label><input v-model="motivo" placeholder="Ej: dolor torácico, fiebre, caída…" /></div>
            <div class="field"><label>Box asignado</label><input v-model="box" placeholder="Ej: Box 3, H1…" /></div>
          </div>
        </div>
      </div>
      <div class="ff-col">
        <div class="panel">
          <div class="panel-h">2 · Signos vitales al ingreso</div>
          <div class="panel-c"><PanelVitales v-if="enc" :enc="enc" /></div>
        </div>
      </div>
    </div>
    <div class="p-add cat-acciones">
      <button class="btn btn-primary cat-btn-guardar" @click="onGuardar">✓ Guardar categorización</button>
    </div>
  </div>
</template>

<style scoped>
/* Le gana también al @media(max-width:1100px) de .ff-cols, como el style en línea. */
.cat-cols{grid-template-columns:1fr 1fr}
.cat-actual{color:var(--primary-dark)}
.cat-acciones{justify-content:center;margin-top:6px}
.cat-btn-guardar{padding:11px 26px;font-size:14.5px}
</style>
