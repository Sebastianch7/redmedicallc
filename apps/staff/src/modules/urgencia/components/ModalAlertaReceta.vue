<script setup lang="ts">
/**
 * Alerta de seguridad de una receta — igual al `html` de `rxRevisar()`
 * (index.html:5586-5633). "Volver y corregir" cancela la emisión; "Entiendo
 * el riesgo, emitir igual" la deja seguir y deja constancia en la
 * auditoría — la decisión última siempre es del médico, esto avisa, no bloquea.
 */
import { computed } from 'vue'
import { Modal } from '@redmedica/ui-kit'
import { RX_SEV } from '../constants'
import { useRxRevisar } from '../composables/useRxRevisar'

const { abierta, alerta, grave, volverACorregir, confirmarConRiesgo } = useRxRevisar()

const alergias = computed(() => alerta.value?.alergias || [])
const interacciones = computed(() => alerta.value?.interacciones || [])
const duplicados = computed(() => alerta.value?.duplicados || [])
const sinReconocer = computed(() => alerta.value?.sin_reconocer || [])
</script>

<template>
  <Modal :open="abierta" :title="grave ? '⚠ Revisá antes de emitir' : 'Revisá esta receta'" @update:open="volverACorregir">
    <div v-if="alergias.length" class="note note-err u-mb-12">
      <b>⚠ ALERGIA DECLARADA</b>
      <div v-for="(a, i) in alergias" :key="i" class="u-mt-8"><b>{{ a.medicamento }}</b><br />{{ a.motivo }}</div>
      <div v-if="alerta?.alergias_declaradas" class="alr-declaradas">En la ficha figura: "{{ alerta.alergias_declaradas }}"</div>
    </div>

    <div v-if="interacciones.length" class="u-mb-12">
      <div class="alr-titulo">Interacciones detectadas</div>
      <div
        v-for="(x, i) in interacciones"
        :key="i"
        :style="{ borderLeft: '4px solid ' + RX_SEV[x.severidad].c, background: RX_SEV[x.severidad].bg, padding: '9px 12px', borderRadius: '6px', marginBottom: '7px' }"
      >
        <div :style="{ fontSize: '11px', fontWeight: 800, color: RX_SEV[x.severidad].c, letterSpacing: '.05em' }">{{ RX_SEV[x.severidad].t }}{{ x.origen === 'ya lo toma' ? ' · YA LO TOMA' : '' }}</div>
        <div class="alr-par">{{ x.a }} + {{ x.b }}</div>
        <div class="u-fs-13 u-mt-3">{{ x.efecto }}</div>
        <div v-if="x.conducta" class="u-fs-13 u-mt-3"><b>Qué hacer:</b> {{ x.conducta }}</div>
      </div>
    </div>

    <div v-if="duplicados.length" class="note note-info u-mb-12"><b>Repetido en esta receta:</b> {{ duplicados.join(', ') }}</div>

    <div v-if="sinReconocer.length" class="note note-info u-mb-12">
      <b>No pude revisar estos renglones</b> porque no los reconocí en el vademécum: {{ sinReconocer.join(', ') }}. Revisalos vos.
    </div>

    <div class="alr-pie">
      Esto es apoyo a la decisión, no un dictamen. El criterio clínico es tuyo. Si igual la emitís, queda registrado en la auditoría junto con la alerta que se mostró.
    </div>

    <template #footer>
      <button class="btn btn-primary" @click="volverACorregir">Volver y corregir</button>
      <button class="btn btn-ghost" @click="confirmarConRiesgo">Entiendo el riesgo, emitir igual</button>
    </template>
  </Modal>
</template>

<style scoped>
.alr-declaradas{margin-top:10px;font-size:12px;opacity:.85}
.alr-titulo{font-weight:700;margin-bottom:6px}
.alr-par{font-weight:700;margin-top:2px}
.alr-pie{font-size:12px;color:var(--ink-soft);border-top:1px solid var(--border);padding-top:10px}
</style>
