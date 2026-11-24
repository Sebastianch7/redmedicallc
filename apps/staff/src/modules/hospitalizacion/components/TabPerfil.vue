<script setup lang="ts">
/**
 * "Perfil" — igual al `pane-perfil` de `openAdmFicha()`/`loadAdmPerfil()`
 * (index.html:8244-8273 y :8462-8483). Reusa `PanelVitales`/`cargarMedicamentos`/
 * `cargarNotas` de `modules/urgencia` tal cual (ya son genéricos por
 * `Encuentro`) — primer caso real de reuso entre ER y hospitalización, antes
 * incluso de T4.hosp.2.
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { ageFromBirthdate, fmtDateTime } from '@redmedica/date-utils'
import { titleCase } from '../../../core/titleCase'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'
import { useFichaAdmision } from '../composables/useFichaAdmision'
import { usePerfilAdmision } from '../composables/usePerfilAdmision'
import { ANT_KINDS } from '../constants'
import { MED_ST } from '../../urgencia/constants'
import PanelVitales from '../../urgencia/components/PanelVitales.vue'

const { admision, enc, guardarDatos } = useFichaAdmision()
const { professionals } = useProfesionales()
const { antecedentes, ultimaEvolucionMedica, notasEnfermeria, medicamentos, cargando, cargar } = usePerfilAdmision()
const { toast } = useNotify()

onMounted(() => enc.value && cargar(enc.value))
watch(
  () => enc.value?.id,
  () => enc.value && cargar(enc.value)
)

const profSeleccionado = ref(admision.value?.professional_id || '')
const room = ref(admision.value?.room || '')
const bed = ref(admision.value?.bed || '')
const reason = ref(admision.value?.reason || '')
const diagnosis = ref(admision.value?.diagnosis || '')

watch(admision, (a) => {
  profSeleccionado.value = a?.professional_id || ''
  room.value = a?.room || ''
  bed.value = a?.bed || ''
  reason.value = a?.reason || ''
  diagnosis.value = a?.diagnosis || ''
})

const iniciales = computed(() => {
  const nombre = (admision.value?.patients?.name || '?').trim()
  return nombre
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
})

const dias = computed(() => {
  if (!admision.value) return 0
  const fin = admision.value.status === 'alta' && admision.value.discharged_at ? new Date(admision.value.discharged_at) : new Date()
  return Math.max(0, Math.floor((fin.getTime() - new Date(admision.value.admitted_at).getTime()) / 86400000))
})

const ultimaEvolucionEnfermeria = computed(() => notasEnfermeria.value[0] || null)
/** Igual al `nurseNotes.slice(0,6)` de `loadAdmPerfil()` (index.html:8480). */
const cuidadosRecientes = computed(() => notasEnfermeria.value.slice(0, 6))

async function onGuardar(): Promise<void> {
  const ok = await guardarDatos(profSeleccionado.value || null, room.value, bed.value, reason.value, diagnosis.value)
  toast(ok ? 'Guardado' : 'No se pudo guardar', ok ? 'ok' : 'err')
}

function onImprimir(): void {
  window.print()
}
</script>

<template>
  <div v-if="admision && enc" class="er-pane">
    <div class="ff-cols">
      <div class="ff-col">
        <div class="panel">
          <div class="panel-h">Resumen de paciente <button class="ph-btn" @click="onImprimir">Imprimir ficha</button></div>
          <div class="panel-c">
            <div class="perfil-id">
              <div class="perfil-avatar">{{ iniciales }}</div>
              <div class="per-id-texto">
                <div class="perfil-name">{{ titleCase(admision.patients?.name || 'Paciente') }}</div>
                <div class="perfil-id-meta"><b>C.I.:</b> {{ admision.patients?.document || '—' }}</div>
                <div class="perfil-id-meta"><b>Edad:</b> {{ ageFromBirthdate(admision.patients?.birthdate ?? null) != null ? ageFromBirthdate(admision.patients?.birthdate ?? null) + ' años' : '—' }} · <b>Días hosp.:</b> {{ dias }}</div>
                <div class="perfil-id-meta"><b>Ingreso:</b> {{ fmtDateTime(admision.admitted_at) }}</div>
              </div>
            </div>
            <div class="field">
              <label>Médico tratante</label>
              <select v-model="profSeleccionado">
                <option value="">— Sin asignar —</option>
                <option v-for="p in professionals" :key="p.id" :value="p.id">{{ p.name }}</option>
              </select>
            </div>
            <div class="row-2">
              <div class="field"><label>Pieza</label><input v-model="room" /></div>
              <div class="field"><label>Cama</label><input v-model="bed" /></div>
            </div>
            <div class="field"><label>Motivo de ingreso</label><input v-model="reason" /></div>
            <div class="field"><label>Diagnóstico de ingreso</label><input v-model="diagnosis" /></div>
            <div class="p-add"><button class="btn btn-primary" @click="onGuardar">Guardar datos</button></div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-h">Antecedentes</div>
          <div class="panel-c">
            <div v-if="cargando" class="doc-empty">Cargando…</div>
            <div v-else-if="!antecedentes.length" class="doc-empty">Sin antecedentes registrados. Se agregan en Evolución médica → Antecedentes.</div>
            <table v-else class="hm-table">
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Título</th>
                  <th>Observaciones</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="a in antecedentes" :key="a.id">
                  <td><b>{{ ANT_KINDS[a.kind] || a.kind }}</b></td>
                  <td>{{ a.title || '—' }}</td>
                  <td>{{ a.observations || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="panel-h">Última evolución médica</div>
          <div class="panel-c">
            <div v-if="cargando" class="doc-empty">Cargando…</div>
            <div v-else-if="!ultimaEvolucionMedica" class="doc-empty">Sin evolución médica registrada.</div>
            <template v-else>
              <div class="ne-meta">{{ fmtDateTime(ultimaEvolucionMedica.created_at) }}{{ ultimaEvolucionMedica.professionals ? ' · ' + ultimaEvolucionMedica.professionals.name : '' }}</div>
              <div class="ne-text">{{ ultimaEvolucionMedica.content }}</div>
            </template>
          </div>
        </div>
      </div>

      <div class="ff-col">
        <div class="panel">
          <div class="panel-h">Signos vitales</div>
          <div class="panel-c"><PanelVitales :enc="enc" read-only /></div>
        </div>

        <div class="panel">
          <div class="panel-h">Medicamentos del paciente</div>
          <div class="panel-c">
            <div v-if="cargando" class="doc-empty">Cargando…</div>
            <div v-else-if="!medicamentos.length" class="doc-empty">Sin medicamentos indicados.</div>
            <table v-else class="hm-table">
              <thead>
                <tr>
                  <th>Medicamento</th>
                  <th>Frecuencia</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="m in medicamentos" :key="m.id">
                  <td><b>{{ m.medication }}</b>{{ m.dose ? ' · ' + m.dose : '' }}{{ m.route ? ' · ' + m.route : '' }}</td>
                  <td>{{ m.frequency || '—' }}</td>
                  <td>{{ MED_ST[m.status] || m.status }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="ff-col">
        <div class="panel">
          <div class="panel-h">Programación de cuidados de enfermería</div>
          <div class="panel-c">
            <div v-if="cargando" class="doc-empty">Cargando…</div>
            <div v-else-if="!cuidadosRecientes.length" class="doc-empty">Sin registros de cuidados.</div>
            <template v-else>
              <div v-for="n in cuidadosRecientes" :key="n.id" class="u-mb-8">
                <div class="ne-meta">{{ fmtDateTime(n.created_at) }}</div>
                <div class="ne-text">{{ n.content }}</div>
              </div>
            </template>
          </div>
        </div>

        <div class="panel">
          <div class="panel-h">Última evolución de enfermería</div>
          <div class="panel-c">
            <div v-if="cargando" class="doc-empty">Cargando…</div>
            <div v-else-if="!ultimaEvolucionEnfermeria" class="doc-empty">Sin evolución de enfermería.</div>
            <template v-else>
              <div class="ne-meta">{{ fmtDateTime(ultimaEvolucionEnfermeria.created_at) }}{{ ultimaEvolucionEnfermeria.professionals ? ' · ' + ultimaEvolucionEnfermeria.professionals.name : '' }}</div>
              <div class="ne-text">{{ ultimaEvolucionEnfermeria.content }}</div>
            </template>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.per-id-texto{min-width:0}
</style>
