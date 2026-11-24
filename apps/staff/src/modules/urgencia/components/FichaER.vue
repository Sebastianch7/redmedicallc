<script setup lang="ts">
/**
 * La ficha de una urgencia — igual a `openERFicha()`/`erTab()` de
 * index.html:6585-6631 y :6763-6778. Las 7 pestañas tienen contenido real
 * (T4.urg.3/4/5/6/7); lo que queda deliberadamente afuera de cada una está
 * documentado en su propio componente (`TabDatoMedico.vue`, `TabEnfermeria.vue`).
 *
 * **Bug corregido (2026-09-07, hallado durante T4.hosp.4):** "Eliminar
 * atención" usaba `isAdminStaff()` (admin/secretaria/caja) en vez de
 * `can('eliminar')` (admin/médico) como el original (index.html:6617) —
 * médico, el rol que más usa esta ficha, no veía el botón que sí debería
 * tener; secretaria/caja lo veían aunque en la práctica no llegan a esta
 * pantalla (`ROLE_ACCESS` no les da `urgencia`).
 */
import { computed } from 'vue'
import { useNotify, Icon } from '@redmedica/ui-kit'
import { fmtDate, ageFromBirthdate } from '@redmedica/date-utils'
import { can, tienePermiso } from '../../../core/roleAccess'
import { useFichaER } from '../composables/useFichaER'
import TabCategorizador from './TabCategorizador.vue'
import TabDatoMedico from './TabDatoMedico.vue'
import TabInterconsultor from './TabInterconsultor.vue'
import TabResultados from './TabResultados.vue'
import TabHistorial from './TabHistorial.vue'
import TabCuentas from './TabCuentas.vue'
import TabEnfermeria from './TabEnfermeria.vue'
import ModalFinalizadoER from './ModalFinalizadoER.vue'
import { useImpresionER } from '../composables/useImpresionER'
import { useFichaPaciente } from '../../pacientes/composables/useFichaPaciente'
import { useDocumentos } from '../../documentos/composables/useDocumentos'
import type { TabFicha } from '../types'
import { documentoConTipo } from '../../../core/pais'
import NotaDev from '../../../components/NotaDev.vue'

const { abierta, visita, enc, tabActiva, cerrar, cambiarTab, finalizar, reabrir, eliminarVisita } = useFichaER()
const { imprimirResumen } = useImpresionER()
const { toast } = useNotify()
const { abrir: abrirFichaPaciente } = useFichaPaciente()
const { abrirCertificado } = useDocumentos()

/** Igual a `closeERFicha();openPatientDetail(patient_id)` de index.html:6571. */
function onVerFichaPaciente(): void {
  const pid = visita.value?.patient_id
  if (!pid) return
  cerrar()
  void abrirFichaPaciente(pid)
}

async function onImprimirAtencion(): Promise<void> {
  if (!visita.value) return
  const ok = await imprimirResumen(visita.value.id)
  if (!ok) toast('No se pudo cargar la atención', 'err')
}

async function onFinOReabrir(): Promise<void> {
  if (visita.value?.status === 'finalizado') {
    const ok = await reabrir()
    toast(ok ? 'Atención reabierta' : 'No se pudo reabrir', ok ? 'ok' : 'err')
    return
  }
  const r = await finalizar()
  toast(r.ok ? 'Atención finalizada' : r.error || 'No se pudo finalizar', r.ok ? 'ok' : 'err')
}

async function onEliminar(): Promise<void> {
  const ok = await eliminarVisita()
  if (ok) toast('Ingreso eliminado', 'ok')
}

const TABS: Array<{ id: TabFicha; label: string }> = [
  { id: 'categorizador', label: 'Categorizador' },
  { id: 'dato', label: 'Dato médico' },
  { id: 'interconsultor', label: 'Interconsultor' },
  { id: 'resultados', label: 'Resultados' },
  { id: 'historial', label: 'Historial' },
  { id: 'enfermeria', label: 'Enfermería' },
]

const paciente = computed(() => visita.value?.patients)
const edad = computed(() => ageFromBirthdate(paciente.value?.birthdate ?? null))
const stLabel = computed(() => {
  const st = visita.value?.status
  return st === 'finalizado' ? 'Finalizada' : st === 'en_atencion' ? 'En atención' : 'En espera'
})

</script>

<template>
  <div v-if="abierta && visita" id="er-ficha" class="show">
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
        <div><span>Motivo</span>{{ visita.chief_complaint || '—' }}</div>
        <div><span>Teléfono</span>{{ paciente?.phone || '—' }}</div>
        <div><span>Box</span>{{ visita.box || '—' }} · <b class="fer-estado">{{ stLabel }}</b></div>
      </div>
      <div class="ff-actions mk-toolbar">
        <button class="mk-tbtn" title="Ficha del paciente" @click="onVerFichaPaciente"><Icon name="documento" :size="18" /></button>
        <button class="mk-tbtn" title="Certificado médico" @click="visita && abrirCertificado(visita.patient_id)"><Icon name="documento" :size="18" /></button>
        <button class="mk-tbtn" title="Imprimir atención" @click="onImprimirAtencion"><Icon name="imprimir" :size="18" /></button>
        <button class="mk-fin" @click="onFinOReabrir">{{ visita.status === 'finalizado' ? 'Reabrir' : 'Fin Consulta' }}</button>
        <button v-if="can('eliminar')" class="mk-tbtn mk-tbtn-del" title="Eliminar atención" @click="onEliminar"><Icon name="papelera" :size="18" /></button>
        <button class="mk-tbtn" title="Volver" @click="cerrar"><Icon name="volver" :size="18" /></button>
      </div>
    </div>

    <div v-if="paciente?.allergies" class="fer-alergias">
      <div class="note note-err u-m-0"><b>⚠ Alergias:</b> {{ paciente.allergies }}</div>
    </div>

    <div class="ff-tabs">
      <button class="ff-tab" @click="cerrar">◄ Listado de pacientes</button>
      <button v-for="t in TABS" :key="t.id" class="ff-tab" :class="{ active: tabActiva === t.id }" @click="cambiarTab(t.id)">{{ t.label }}</button>
      <button v-if="tienePermiso('caja_ver')" class="ff-tab" :class="{ active: tabActiva === 'cuentas' }" @click="cambiarTab('cuentas')"><Icon name="dinero" :size="14" /> Cuentas</button>
    </div>

    <div class="ff-body">
      <TabCategorizador v-if="tabActiva === 'categorizador'" />
      <TabDatoMedico v-else-if="tabActiva === 'dato'" />
      <TabInterconsultor v-else-if="tabActiva === 'interconsultor'" />
      <TabResultados v-else-if="tabActiva === 'resultados'" />
      <TabHistorial v-else-if="tabActiva === 'historial' && visita" :patient-id="visita.patient_id" :current-id="visita.id" />
      <TabCuentas v-else-if="tabActiva === 'cuentas'" />
      <TabEnfermeria v-else-if="tabActiva === 'enfermeria' && enc" :enc="enc" :prof-id="visita?.professional_id ?? null" />
      <div v-else class="er-pane">
        <div class="doc-empty fer-no-disp">Esta pestaña no está disponible.<NotaDev>Pestaña sin migrar.</NotaDev></div>
      </div>
    </div>

    <ModalFinalizadoER />
  </div>
</template>

<style scoped>
/* .ff-header.pt-bar .pt-grid b{color:#fff} (0,3,1) pisaría el color: se sube la especificidad. */
.pt-bar .pt-grid b.fer-estado{color:#c8dfd4}
.fer-alergias{padding:8px 14px 0}
.fer-no-disp{padding:40px 0;text-align:center}
</style>
