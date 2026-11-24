<script setup lang="ts">
/**
 * La ficha de una hospitalización — igual a `openAdmFicha()`/`admTab()` de
 * index.html:8200-8241 y :8485-8501. Las 8 pestañas tienen contenido real
 * (T4.hosp.1 cierra con "Evolución médica" — `TabEvolucion.vue`, reusa los
 * paneles ya genéricos de Urgencia — y "Historial" — `TabHistorial.vue`,
 * generalizado para tomar `patientId`/`currentId` por prop en vez de
 * depender de `useFichaER()`).
 *
 * **Sin botón "Eliminar hospitalización" en el header, a propósito:**
 * `deleteAdm(id)` (index.html:8807-8813) está definida y expuesta en
 * `window`, pero ningún botón la invoca — código muerto, igual que
 * `saveDischarge()`/`discharge_instructions` que ya se encontró en T4.urg.8.
 * `printAdmSummary(id)` (index.html:8815+) tampoco tiene botón que la
 * dispare — mismo caso.
 */
import { computed } from 'vue'
import { fmtDate, ageFromBirthdate } from '@redmedica/date-utils'
import { useFichaAdmision } from '../composables/useFichaAdmision'
import TabPerfil from './TabPerfil.vue'
import TabIngreso from './TabIngreso.vue'
import TabCirugias from './TabCirugias.vue'
import TabEpicrisis from './TabEpicrisis.vue'
import TabEnfermeria from '../../urgencia/components/TabEnfermeria.vue'
import TabMenuEnfermeria from './TabMenuEnfermeria.vue'
import TabEvolucion from './TabEvolucion.vue'
import TabHistorial from '../../urgencia/components/TabHistorial.vue'
import type { TabAdmision } from '../types'
import { useExamenesResultados } from '../../pacientes/composables/useExamenesResultados'
import { documentoConTipo } from '../../../core/pais'

const { abierta, admision, enc, tabActiva, cerrar, cambiarTab } = useFichaAdmision()

const { abrir: abrirExamenes } = useExamenesResultados()

/** Igual a `openPatientExams(patient_id)` de index.html:8184. */
function onVerExamenes(): void {
  if (admision.value?.patient_id) void abrirExamenes(admision.value.patient_id)
}

const TABS: Array<{ id: TabAdmision; label: string }> = [
  { id: 'perfil', label: 'Perfil' },
  { id: 'ingreso', label: 'Ingreso' },
  { id: 'evolucion', label: 'Evolución médica' },
  { id: 'cirugias', label: 'Cirugías' },
  { id: 'epicrisis', label: 'Epicrisis' },
  { id: 'historial', label: 'Historial' },
  { id: 'enfermeria', label: 'Ficha enfermería' },
  { id: 'menuenf', label: 'Menú enfermería' },
]

const paciente = computed(() => admision.value?.patients)
const edad = computed(() => ageFromBirthdate(paciente.value?.birthdate ?? null))
const dias = computed(() => {
  if (!admision.value) return 0
  const fin = admision.value.status === 'alta' && admision.value.discharged_at ? new Date(admision.value.discharged_at) : new Date()
  return Math.max(0, Math.floor((fin.getTime() - new Date(admision.value.admitted_at).getTime()) / 86400000))
})
</script>

<template>
  <div v-if="abierta && admision" id="adm-ficha" class="show">
    <div class="ff-header pt-bar">
      <button class="icon-btn" title="Volver" @click="cerrar">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15 6l-6 6 6 6" /></svg>
      </button>
      <div class="pt-photo">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg>
      </div>
      <div class="pt-grid">
        <div><span>Paciente</span><b>{{ paciente?.name || '—' }}</b></div>
        <div><span>Documento</span>{{ documentoConTipo(paciente?.document, paciente?.document_type) || '—' }}</div>
        <div><span>Nacimiento</span>{{ paciente?.birthdate ? fmtDate(paciente.birthdate) : '—' }}{{ edad != null ? ' (' + edad + ' a)' : '' }}</div>
        <div><span>Ingreso</span>{{ fmtDate(admision.admitted_at) }}</div>
        <div><span>Cama</span>{{ [admision.room, admision.bed].filter(Boolean).join(' / ') || '—' }}</div>
        <div><span>Estado</span><b class="fa-estado">{{ admision.status === 'alta' ? 'Dado de alta' : 'Hospitalizado' }}</b> · Día {{ dias }}</div>
      </div>
      <div class="ff-actions">
        <button class="icon-btn2" title="Exámenes y resultados" @click="onVerExamenes">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v6l-5 8.5A2 2 0 0 0 6.7 21h10.6a2 2 0 0 0 1.7-3.5L14 9V3" /><path d="M7.5 14h9" /></svg>
        </button>
        <button class="btn btn-ghost" @click="cerrar">Volver</button>
      </div>
    </div>

    <div v-if="paciente?.allergies" class="fa-alergias">
      <div class="note note-err u-m-0"><b>⚠ Alergias:</b> {{ paciente.allergies }}</div>
    </div>

    <div class="adm-tabs">
      <button class="adm-tab" @click="cerrar">◄ Lista de pacientes</button>
      <button v-for="t in TABS" :key="t.id" class="adm-tab" :class="{ active: tabActiva === t.id }" @click="cambiarTab(t.id)">{{ t.label }}</button>
    </div>

    <div class="ff-body">
      <TabPerfil v-if="tabActiva === 'perfil'" />
      <TabIngreso v-else-if="tabActiva === 'ingreso'" />
      <TabEvolucion v-else-if="tabActiva === 'evolucion'" />
      <TabCirugias v-else-if="tabActiva === 'cirugias'" />
      <TabEpicrisis v-else-if="tabActiva === 'epicrisis'" />
      <TabHistorial v-else-if="tabActiva === 'historial'" :patient-id="admision.patient_id" :current-id="admision.id" />
      <TabEnfermeria v-else-if="tabActiva === 'enfermeria' && enc" :enc="enc" :prof-id="admision.professional_id" />
      <TabMenuEnfermeria v-else-if="tabActiva === 'menuenf' && enc" :enc="enc" :prof-id="admision.professional_id" />
    </div>
  </div>
</template>

<style scoped>
/* contexto .pt-bar .pt-grid: .ff-header.pt-bar .pt-grid b{color:#fff} es (0,3,1) */
.pt-bar .pt-grid b.fa-estado{color:#c8dfd4}
.fa-alergias{padding:8px 14px 0}
</style>
