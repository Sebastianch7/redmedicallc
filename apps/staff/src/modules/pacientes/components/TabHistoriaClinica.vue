<script setup lang="ts">
/**
 * "Historia clínica" — igual a `renderHistoria()` de index.html:4826-4852:
 * las 3 áreas (consultas/urgencias/hospitalizaciones), ordenadas de más
 * reciente a más vieja. Agregado sobre el original: una 4ª área "Citas" con
 * la trazabilidad de cada cita de la agenda (agendada → llegó → entró → se
 * atendió, o anulada), porque una cita marcada "atendida" desde la agenda
 * sin abrir la consulta no dejaba ningún rastro en la historia. Clic en una urgencia/hospitalización cierra esta
 * ficha y abre la suya propia (`useFichaER`/`useFichaAdmision`, ya
 * construidas) — igual a `closeModal();openERFicha(...)` del original.
 */
import { computed, onMounted, watch } from 'vue'
import { fmtDateTime, hm } from '@redmedica/date-utils'
import { STATUS } from '../../agenda/constants'
import { pasosCita } from '../helpers'
import { useFichaPaciente } from '../composables/useFichaPaciente'
import { useHistoriaPaciente } from '../composables/useHistoriaPaciente'
import { useConsulta } from '../composables/useConsulta'
import { useModuloShell } from '../../../core/moduloShell'
import { useFichaER } from '../../urgencia/composables/useFichaER'
import { useFichaAdmision } from '../../hospitalizacion/composables/useFichaAdmision'

const { paciente, pacienteId, cerrar: cerrarFicha } = useFichaPaciente()
const { historia, cargando, cargar } = useHistoriaPaciente()
const { abrir: abrirConsulta } = useConsulta()
const { mostrarModulo } = useModuloShell()
const { abrir: abrirFichaER } = useFichaER()
const { abrir: abrirFichaAdmision } = useFichaAdmision()

const citas = computed(() => [...(historia.value?.citas || [])].sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime()))
/** Consulta registrada para cada cita (por `consultations.appointment_id`). */
const consultaDeCita = computed(() => new Map((historia.value?.consultas || []).filter((c) => c.appointment_id).map((c) => [c.appointment_id as string, c.id])))
function mismoDia(a: string, b: string): boolean {
  return new Date(a).toDateString() === new Date(b).toDateString()
}
const consultas = computed(() => [...(historia.value?.consultas || [])].sort((a, b) => new Date(b.consulted_at).getTime() - new Date(a.consulted_at).getTime()))
const urgencias = computed(() => [...(historia.value?.urgencias || [])].sort((a, b) => new Date(b.arrived_at).getTime() - new Date(a.arrived_at).getTime()))
const hospitalizaciones = computed(() => [...(historia.value?.hospitalizaciones || [])].sort((a, b) => new Date(b.admitted_at).getTime() - new Date(a.admitted_at).getTime()))

// Igual a `openConsultation()`/`modal()` de index.html: el original usa un único modal
// global, así que abrir la consulta reemplaza la ficha (no quedan dos superpuestas);
// "Volver"/"×" en la consulta la vuelve a abrir en "historia" (ver `ModalConsulta.vue`).
function onNuevaConsulta(): void {
  if (!pacienteId.value) return
  const pid = pacienteId.value
  cerrarFicha()
  void abrirConsulta(pid, null)
}

function onVerConsulta(id: string): void {
  if (!pacienteId.value) return
  const pid = pacienteId.value
  cerrarFicha()
  void abrirConsulta(pid, id)
}

function onVerCita(id: string): void {
  const consultaId = consultaDeCita.value.get(id)
  if (consultaId) onVerConsulta(consultaId)
}

function onVerUrgencia(id: string): void {
  cerrarFicha()
  mostrarModulo('urgencia')
  void abrirFichaER(id)
}

function onVerHospitalizacion(id: string): void {
  cerrarFicha()
  mostrarModulo('hospitalizacion')
  void abrirFichaAdmision(id)
}

onMounted(() => pacienteId.value && cargar(pacienteId.value, paciente.value?.name))
watch(pacienteId, (id) => id && cargar(id, paciente.value?.name))
</script>

<template>
  <div class="u-fila u-mb-12">
    <div class="u-flex-1 u-fw6 u-suave">Historia clínica por áreas</div>
    <button class="btn btn-primary" @click="onNuevaConsulta">+ Nueva consulta</button>
  </div>

  <div v-if="cargando" class="list-empty">Cargando…</div>
  <template v-else-if="historia">
    <div class="hist-section">
      <div class="hist-section-h hc-citas"><span class="hc-citas-t">Citas</span><span class="hist-count">{{ citas.length }}</span></div>
      <div v-if="!citas.length" class="doc-empty hc-vacio">Sin registros en esta área.</div>
      <div v-for="t in citas" :key="t.id" class="hist-card" :style="{ cursor: consultaDeCita.get(t.id) ? 'pointer' : 'default' }" @click="onVerCita(t.id)">
        <div class="hist-date">{{ fmtDateTime(t.starts_at) }}</div>
        <div class="hist-main">
          <div class="hist-dx">
            <span class="cita-st" :style="{ background: (STATUS[t.status]?.color || '#8d948e') + '1f', color: STATUS[t.status]?.color || '#8d948e' }">{{ STATUS[t.status]?.label || t.status }}</span>
            {{ t.reason || (t.is_telemedicine ? 'Videollamada' : 'Consulta') }}
          </div>
          <div class="hist-sub">{{ t.professionals?.name || 'Sin médico' }}{{ t.is_telemedicine ? ' · Videollamada' : '' }}</div>
          <div class="cita-pasos">
            <span v-for="(paso, i) in pasosCita(t)" :key="i">{{ i ? ' → ' : '' }}{{ paso.texto }} <b>{{ mismoDia(paso.cuando, t.starts_at) ? hm(paso.cuando) : fmtDateTime(paso.cuando) }}</b></span>
          </div>
          <div v-if="t.status === 'atendida' && !consultaDeCita.get(t.id)" class="cita-sin-consulta">Se marcó atendida sin registro de consulta.</div>
        </div>
        <span v-if="consultaDeCita.get(t.id)" class="lr-open">Ver consulta ›</span>
      </div>
    </div>

    <div class="hist-section">
      <div class="hist-section-h hc-consultas"><span class="u-primario">Consultas médicas</span><span class="hist-count">{{ consultas.length }}</span></div>
      <div v-if="!consultas.length" class="doc-empty hc-vacio">Sin registros en esta área.</div>
      <div v-for="c in consultas" :key="c.id" class="hist-card" @click="onVerConsulta(c.id)">
        <div class="hist-date">{{ fmtDateTime(c.consulted_at) }}</div>
        <div class="hist-main">
          <div class="hist-dx">{{ c.diagnosis || 'Sin diagnóstico' }}</div>
          <div class="hist-sub">{{ c.reason ? c.reason + ' · ' : '' }}{{ c.professionals?.name || 'Sin médico' }}</div>
        </div>
        <span class="lr-open">Ver ›</span>
      </div>
    </div>

    <div class="hist-section">
      <div class="hist-section-h hc-urgencias"><span class="hc-urgencias-t">Urgencias</span><span class="hist-count">{{ urgencias.length }}</span></div>
      <div v-if="!urgencias.length" class="doc-empty hc-vacio">Sin registros en esta área.</div>
      <div v-for="e in urgencias" :key="e.id" class="hist-card" @click="onVerUrgencia(e.id)">
        <div class="hist-date">{{ fmtDateTime(e.arrived_at) }}</div>
        <div class="hist-main">
          <div class="hist-dx">{{ e.diagnosis || 'Sin diagnóstico' }}</div>
          <div class="hist-sub">{{ e.chief_complaint ? e.chief_complaint + ' · ' : '' }}{{ e.professionals?.name || 'Sin médico' }}</div>
        </div>
        <span class="lr-open">Ver ›</span>
      </div>
    </div>

    <div class="hist-section">
      <div class="hist-section-h hc-hosp"><span class="hc-hosp-t">Hospitalizaciones</span><span class="hist-count">{{ hospitalizaciones.length }}</span></div>
      <div v-if="!hospitalizaciones.length" class="doc-empty hc-vacio">Sin registros en esta área.</div>
      <div v-for="a in hospitalizaciones" :key="a.id" class="hist-card" @click="onVerHospitalizacion(a.id)">
        <div class="hist-date">{{ fmtDateTime(a.admitted_at) }}</div>
        <div class="hist-main">
          <div class="hist-dx">{{ a.diagnosis || 'Sin diagnóstico' }}</div>
          <div class="hist-sub">{{ a.reason ? a.reason + ' · ' : '' }}{{ a.professionals?.name || 'Sin médico' }} · {{ a.status === 'alta' ? 'Alta' : 'Activo' }}</div>
        </div>
        <span class="lr-open">Ver ›</span>
      </div>
    </div>
  </template>
</template>

<style scoped>
.hc-citas{border-left-color:#0f8a4d}
.hc-citas-t{color:#0f8a4d}
.hc-consultas{border-left-color:var(--primary)}
.hc-urgencias{border-left-color:#e5674f}
.hc-urgencias-t{color:#e5674f}
.hc-hosp{border-left-color:#8b5cd6}
.hc-hosp-t{color:#8b5cd6}
.hc-vacio{padding:8px 0}
</style>
