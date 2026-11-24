<script setup lang="ts">
/** Igual a `abrirHuecos()`/`buscarHuecos()` de index.html:3204-3277. */
import { Modal, useNotify } from '@redmedica/ui-kit'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'
import { usePacientes } from '../../pacientes/composables/usePacientes'
import { titleCase } from '../../../core/titleCase'
import { useBuscarHueco } from '../composables/useBuscarHueco'
import type { Hueco } from '../types'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { abierta, profesionalId, desde, pacienteId, motivo, huecosPorDia, sinHorario, buscando, error, cerrar, buscar, tomar } = useBuscarHueco()
const { professionals } = useProfesionales()
const { pacientes } = usePacientes()
const { toast } = useNotify()

function diaLabel(d: string): string {
  return new Date(d + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
}

function horaLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
}

async function onTomar(h: Hueco): Promise<void> {
  const ok = await tomar(h)
  if (ok) toast('Cita agendada para el ' + new Date(h.desde).toLocaleString('es-ES'), 'ok')
}
</script>

<template>
  <Modal :open="abierta" title="Buscar el primer hueco" @update:open="cerrar">
    <NotaAyuda>Muestra los huecos reales: respeta el horario de cada profesional, sus bloqueos y lo que ya tiene agendado. Elegí uno y queda la cita creada.</NotaAyuda>

    <div class="row-2">
      <div class="field">
        <label>Profesional</label>
        <select v-model="profesionalId" @change="buscar">
          <option value="">Cualquiera</option>
          <option v-for="p in professionals" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
      </div>
      <div class="field"><label>Desde</label><input v-model="desde" type="date" @change="buscar" /></div>
    </div>
    <div class="field">
      <label>Paciente <span class="u-fw4 u-suave">(opcional — si lo elegís, la cita se crea a su nombre)</span></label>
      <select v-model="pacienteId">
        <option value="">— Sin paciente —</option>
        <option v-for="p in pacientes" :key="p.id" :value="p.id">{{ titleCase(p.name) }}</option>
      </select>
    </div>
    <div class="field"><label>Motivo</label><input v-model="motivo" placeholder="Ej: Control, primera consulta…" /></div>

    <div v-if="error" class="note note-err">{{ error }}</div>
    <div v-else-if="buscando" class="doc-empty">Buscando…</div>
    <div v-else-if="!huecosPorDia.length" class="doc-empty">
      No hay huecos en los próximos 60 días.
      <template v-if="sinHorario.length">
        <br /><br />
        <b>Ojo:</b> {{ sinHorario.join(', ') }} no {{ sinHorario.length > 1 ? 'tienen' : 'tiene' }} horario de atención cargado, así que no
        {{ sinHorario.length > 1 ? 'aparecen' : 'aparece' }} acá. Cargalo en Horarios.
      </template>
    </div>
    <template v-else>
      <div v-if="sinHorario.length" class="note note-info hueco-aviso">
        <b>{{ sinHorario.join(', ') }}</b> no aparece{{ sinHorario.length > 1 ? 'n' : '' }} acá: todavía no tiene{{ sinHorario.length > 1 ? 'n' : '' }} horario cargado.
      </div>
      <div v-for="[dia, huecos] in huecosPorDia" :key="dia" class="u-mb-14">
        <div class="hueco-dia">{{ diaLabel(dia) }}</div>
        <div class="hueco-lista">
          <button v-for="h in huecos" :key="h.professional_id + h.desde" class="btn hueco-btn" @click="onTomar(h)">
            <b>{{ horaLabel(h.desde) }}</b>
            <div class="u-fs-11 u-suave u-fw4">{{ h.profesional }}{{ h.box ? ' · ' + h.box : '' }}</div>
          </button>
        </div>
      </div>
    </template>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrar">Cerrar</button>
    </template>
  </Modal>
</template>

<style scoped>
.hueco-aviso{background:#fff4d6;border-color:#f0d089;color:#8a5300;margin-bottom:12px}
.hueco-dia{font-weight:700;font-size:13px;color:var(--ink-soft);margin-bottom:7px;text-transform:capitalize}
.hueco-lista{display:flex;gap:7px;flex-wrap:wrap}
.hueco-btn{padding:7px 12px;text-align:left}
</style>
