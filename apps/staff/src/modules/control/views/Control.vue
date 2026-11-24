<script setup lang="ts">
/**
 * "Control médico" — igual a `#view-control`/`loadControlMedico()`/
 * `ctrlTab()`/`renderControlList()` de index.html:1572-1604 y :5909-5977
 * (T4.control.1). El acotado a "pacientes que el médico atendió" vive en
 * `useControl().cargar()` (T4.control.2) — nunca se filtra en el cliente
 * sobre una lista ya traída sin el `scope`.
 */
import { computed, onMounted } from 'vue'
import { Icon, useNotify } from '@redmedica/ui-kit'
import { KIND_NOMBRE } from '../constants'
import { cclean, ctrlDateTime, ctrlInitials, ctrlTime } from '../helpers'
import { useControl } from '../composables/useControl'
import PanelConversacion from '../components/PanelConversacion.vue'
import type { PatientRequestRaw } from '../types'

const { tabActiva, sols, cargando, conversaciones, noLeidosCount, pendientesCount, puedeGestionarSolicitudes, detalleAbierto, cargar, cambiarTab, abrirConversacion, cambiarEstado, agendarDesdeSolicitud } = useControl()
const { toast } = useNotify()

function medicoDeSolicitud(s: PatientRequestRaw): string | null {
  return s.professionals?.name ? cclean(s.professionals.name) : null
}

function conMedicoElegido(s: PatientRequestRaw): boolean {
  return (s.kind === 'control' || s.kind === 'refill') && !!medicoDeSolicitud(s)
}

async function onAgendar(s: PatientRequestRaw): Promise<void> {
  await agendarDesdeSolicitud(s)
}

async function onCambiarEstado(s: PatientRequestRaw, status: 'en_proceso' | 'resuelto' | 'rechazado'): Promise<void> {
  await cambiarEstado(s, status)
}

async function onActualizar(): Promise<void> {
  await cargar()
  toast('Actualizado', 'ok')
}

const sinConversaciones = computed(() => !cargando.value && !conversaciones.value.length)
const sinSolicitudes = computed(() => !cargando.value && !sols.value.length)

onMounted(cargar)
</script>

<template>
  <div class="cmed-vista">
    <div class="toolbar">
      <h2 class="cmed-titulo">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="var(--primary)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>
        Control médico
      </h2>
      <div class="spacer"></div>
      <button class="btn" @click="onActualizar"><Icon name="refrescar" :size="18" /> Actualizar</button>
    </div>

    <template v-if="!detalleAbierto">
      <div class="ctrl-tabs">
        <button class="ctrl-tab" :class="{ active: tabActiva === 'msg' }" @click="cambiarTab('msg')">
          <Icon name="chat" :size="18" /> Mensajes <span v-if="noLeidosCount" class="ctab-count">{{ noLeidosCount }}</span>
        </button>
        <button class="ctrl-tab" :class="{ active: tabActiva === 'sol' }" @click="cambiarTab('sol')">
          <Icon name="historia" :size="18" /> Solicitudes <span v-if="pendientesCount" class="ctab-count">{{ pendientesCount }}</span>
        </button>
      </div>

      <div v-if="cargando" class="doc-empty">Cargando…</div>
      <template v-else-if="tabActiva === 'msg'">
        <div v-if="sinConversaciones" class="doc-empty cmed-vacio">No hay mensajes de pacientes.</div>
        <TransitionGroup name="conv" tag="div">
        <div v-for="c in conversaciones" :key="c.pid" class="conv-item" :class="{ unread: c.noLeidos }" @click="abrirConversacion(c.pid)">
          <div class="conv-av">{{ ctrlInitials(c.nombre) || 'P' }}</div>
          <div class="conv-main">
            <div class="conv-name">{{ c.nombre || 'Paciente' }} <span v-if="c.noLeidos" class="conv-dot"></span></div>
            <div class="conv-last">{{ c.ultimo.sender === 'medico' ? 'Vos: ' : '' }}{{ c.ultimo.body }}</div>
          </div>
          <div class="conv-time">{{ ctrlTime(c.ultimo.created_at) }}</div>
        </div>
        </TransitionGroup>
      </template>
      <template v-else>
        <div v-if="sinSolicitudes" class="doc-empty cmed-vacio">No hay solicitudes.</div>
        <div v-for="s in sols" :key="s.id" class="sol-item">
          <div class="s-top">
            <span class="sol-kind">{{ KIND_NOMBRE[s.kind] || s.kind }}</span>
            <span class="req-badge" :class="s.status">{{ s.status }}</span>
          </div>
          <div class="antec-row"><b>{{ cclean(s.patients?.name || '') }}</b> · {{ s.patients?.document || '' }}</div>
          <div v-if="conMedicoElegido(s)" class="antec-row cmed-medico">
            <b>{{ s.kind === 'control' ? 'Agendar con:' : 'Receta la hace:' }}</b> {{ medicoDeSolicitud(s) }} <span class="u-tenue">(elegido por el paciente)</span>
          </div>
          <div v-if="s.detail" class="antec-row">{{ s.detail }}</div>
          <div class="antec-row u-tenue u-fs-12">{{ ctrlDateTime(s.created_at) }}</div>
          <div v-if="puedeGestionarSolicitudes" class="sol-actions">
            <button v-if="(s.kind === 'control' || s.kind === 'refill') && s.patient_id" class="btn btn-primary" @click="onAgendar(s)"><Icon name="agenda" :size="16" /> Agendar hora con el médico</button>
            <button v-if="s.status !== 'en_proceso'" class="btn" @click="onCambiarEstado(s, 'en_proceso')">En proceso</button>
            <button v-if="s.status !== 'resuelto'" class="btn" :class="{ 'btn-primary': !(s.kind === 'control' || s.kind === 'refill') }" @click="onCambiarEstado(s, 'resuelto')">✓ Autorizar</button>
            <button v-if="s.status !== 'rechazado'" class="btn" @click="onCambiarEstado(s, 'rechazado')">Rechazar</button>
          </div>
          <div v-else class="antec-row u-tenue u-fs-12 u-mt-8"><Icon name="candado" :size="14" /> La secretaría gestiona esta solicitud.</div>
        </div>
      </template>
    </template>

    <PanelConversacion v-else />
  </div>
</template>

<style scoped>
.cmed-vista{flex:1;min-height:0;display:flex;flex-direction:column}
.cmed-titulo{font-family:var(--font-display);font-size:20px;display:flex;align-items:center;gap:9px}
/* (0,2,0) le gana a `.doc-empty` (0,1,0) en padding. */
.cmed-vacio{padding:34px}
/* (0,2,0) le gana a `.antec-row` (0,1,0) en color. */
.cmed-medico{color:var(--primary-dark)}
</style>
