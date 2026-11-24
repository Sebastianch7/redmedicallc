<script setup lang="ts">
/**
 * Ficha del paciente (T4.pac.1) — igual al modal de `openPatientDetail()`
 * de index.html:4585-4597. Montado global en `App.vue` (se abre desde el
 * buscador de Agenda, desde Control médico, o desde cualquier otra
 * pantalla — nunca hay más de una ficha abierta a la vez).
 */
import { computed } from 'vue'
import { Modal } from '@redmedica/ui-kit'
import { ageFromBirthdate } from '@redmedica/date-utils'
import { useFichaPaciente } from '../composables/useFichaPaciente'
import TabFichaDatos from './TabFichaDatos.vue'
import TabHistoriaClinica from './TabHistoriaClinica.vue'
import TabDocumentosPaciente from './TabDocumentosPaciente.vue'
import ModalConsentimientoDatos from './ModalConsentimientoDatos.vue'
import ModalConsulta from './ModalConsulta.vue'
import { documentoConTipo } from '../../../core/pais'

const { abierta, paciente, cargando, tabActiva, cerrar, cambiarTab } = useFichaPaciente()

const edad = computed(() => (paciente.value?.birthdate ? ageFromBirthdate(paciente.value.birthdate) : null))
const subtitulo = computed(() => {
  if (!paciente.value) return ''
  return [paciente.value.document ? documentoConTipo(paciente.value.document, paciente.value.document_type) : null, edad.value != null ? edad.value + ' años' : null, paciente.value.phone].filter(Boolean).join(' · ') || 'Ficha del paciente'
})
</script>

<template>
  <Modal :open="abierta" full :title="paciente?.name || 'Paciente'" @update:open="cerrar">
    <template #header>
      <div>
        <h2 class="u-m-0">{{ paciente?.name || 'Paciente' }}</h2>
        <div class="clinic-sub">{{ subtitulo }}</div>
      </div>
    </template>

    <div v-if="cargando" class="doc-empty">Cargando…</div>
    <template v-else-if="paciente">
      <div class="tabs">
        <button class="tab" :class="{ active: tabActiva === 'ficha' }" @click="cambiarTab('ficha')">Ficha</button>
        <button class="tab" :class="{ active: tabActiva === 'historia' }" @click="cambiarTab('historia')">Historia clínica</button>
        <button class="tab" :class="{ active: tabActiva === 'documentos' }" @click="cambiarTab('documentos')">Documentos</button>
      </div>
      <div class="mf-inner">
        <TabFichaDatos v-if="tabActiva === 'ficha'" />
        <TabHistoriaClinica v-else-if="tabActiva === 'historia'" />
        <TabDocumentosPaciente v-else-if="tabActiva === 'documentos'" />
      </div>
    </template>
  </Modal>

  <ModalConsentimientoDatos />
  <ModalConsulta />
</template>
