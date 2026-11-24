<script setup lang="ts">
/** Igual a `abrirSala()` de index.html:2894-2921 — solo lectura, los datos ya vienen de `agenda_rango` (`cargarContexto()`). */
import { Modal } from '@redmedica/ui-kit'
import { titleCase } from '../../../core/titleCase'
import { hm } from '@redmedica/date-utils'
import { STATUS } from '../constants'
import type { SalaItem } from '../types'
import NotaAyuda from '../../../components/NotaAyuda.vue'

defineProps<{ open: boolean; sala: SalaItem[] }>()
const emit = defineEmits<{ 'update:open': [value: boolean] }>()

function color(x: SalaItem): string {
  if (x.esperando_ahora === false || x.estado !== 'en_sala') return 'var(--ink-soft)'
  const esp = x.espera_min || 0
  return esp >= 45 ? '#b0413e' : esp >= 20 ? '#b26a00' : '#0b6b3a'
}
function ahora(x: SalaItem): boolean {
  return x.esperando_ahora !== false && x.estado === 'en_sala'
}
</script>

<template>
  <Modal :open="open" title="Sala de espera" size="lg" @update:open="(v) => emit('update:open', v)">
    <div v-if="!sala.length" class="doc-empty">No hay nadie en sala en este momento.</div>
    <template v-else>
      <NotaAyuda class="u-mb-12">Ordenados por hora de llegada. En rojo, los que llevan más de 45 minutos esperando.</NotaAyuda>
      <table class="audit-table">
        <thead>
          <tr>
            <th>Paciente</th>
            <th>Profesional</th>
            <th>Hora de cita</th>
            <th>Llegó</th>
            <th>Esperando</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(x, i) in sala" :key="i" :style="ahora(x) ? undefined : { opacity: 0.7 }">
            <td><b>{{ titleCase(x.paciente || '—') }}</b></td>
            <td>{{ x.profesional || '—' }}</td>
            <td class="u-nowrap">{{ x.hora ? hm(x.hora) : '—' }}</td>
            <td class="u-nowrap">{{ x.llego ? hm(x.llego) : '—' }}</td>
            <td>
              <b :style="{ color: color(x) }">{{ x.espera_min || 0 }} min</b>
              <div v-if="!ahora(x)" class="u-fs-11 u-tenue">esperó</div>
            </td>
            <td><span class="pill-status" :style="{ color: '#fff', background: STATUS[x.estado]?.color || '#888' }">{{ STATUS[x.estado]?.label || x.estado }}</span></td>
          </tr>
        </tbody>
      </table>
    </template>
    <template #footer>
      <div class="spacer"></div>
      <button class="btn" @click="emit('update:open', false)">Cerrar</button>
    </template>
  </Modal>
</template>
