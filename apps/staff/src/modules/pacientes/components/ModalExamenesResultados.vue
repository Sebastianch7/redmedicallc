<script setup lang="ts">
/** "Exámenes y resultados" — igual a `openPatientExams()` de index.html:4960-4991. Solo lectura. */
import { Icon, Modal } from '@redmedica/ui-kit'
import { fmtDate, fmtDateTime } from '@redmedica/date-utils'
import { useExamenesResultados } from '../composables/useExamenesResultados'
import { useFichaPaciente } from '../composables/useFichaPaciente'

const { modalAbierto, cargando, ordenes, resultados, cerrar } = useExamenesResultados()
const { paciente } = useFichaPaciente()
</script>

<template>
  <Modal :open="modalAbierto" size="xl" :title="'Exámenes y resultados — ' + (paciente?.name || 'Paciente')" @update:open="cerrar">
    <div v-if="cargando" class="doc-empty">Cargando…</div>
    <template v-else>
      <div class="section-label mer-titulo-primero"><Icon name="historia" :size="16" /> Resultados en línea</div>
      <table v-if="resultados.length" class="hm-table">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Examen</th>
            <th>Categoría</th>
            <th>Estado</th>
            <th>Resultado</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in resultados" :key="i">
            <td>{{ r.performed_at ? fmtDate(r.performed_at) : '—' }}</td>
            <td><b>{{ r.name || '—' }}</b></td>
            <td>{{ r.category || '—' }}</td>
            <td>{{ r.status || '—' }}</td>
            <td>
              <a v-if="r.file_url" :href="r.file_url" target="_blank">Ver archivo</a>
              <template v-else>{{ r.report ? r.report.slice(0, 80) : '—' }}</template>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-else class="doc-empty">Todavía no hay resultados cargados.</div>

      <div class="section-label mer-titulo-historial"><Icon name="gota" :size="16" /> Exámenes solicitados (historial)</div>
      <div v-if="!ordenes.length" class="doc-empty">Sin exámenes solicitados.</div>
      <div v-for="o in ordenes" :key="o.id" class="pex-card">
        <div class="pex-date">{{ fmtDateTime(o.created_at) }}{{ o.professionals ? ' · ' + o.professionals.name : '' }}</div>
        <div class="pex-items">
          <span v-for="(it, i) in o.items" :key="i" class="pex-chip">{{ it.name || '' }}<em v-if="it.category"> ({{ it.category }})</em></span>
          <template v-if="!o.items.length">—</template>
        </div>
        <div v-if="o.clinical_info" class="pex-sub">{{ o.clinical_info }}</div>
      </div>
    </template>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-primary" @click="cerrar">Cerrar</button>
    </template>
  </Modal>
</template>

<style scoped>
.mer-titulo-primero{margin-top:0}
.mer-titulo-historial{margin-top:20px}
</style>
