<script setup lang="ts">
/**
 * "Dato médico" — igual al pane `erpane-dato` de index.html:6633-6714. Las
 * partes que todavía dependen de otra pestaña propia (interconsultas/cirugías)
 * avisan en vez de romper.
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { fmtDate, fmtDateTime } from '@redmedica/date-utils'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'
import { useFichaER } from '../composables/useFichaER'
import { useImpresionER } from '../composables/useImpresionER'
import { useFichaPaciente } from '../../pacientes/composables/useFichaPaciente'
import { useDocumentos } from '../../documentos/composables/useDocumentos'
import { useIndicaciones } from '../../indicaciones/composables/useIndicaciones'
import BotonCie10 from '../../../components/BotonCie10.vue'
import { DISPO } from '../constants'
import PanelVitales from './PanelVitales.vue'
import PanelNotas from './PanelNotas.vue'
import PanelRecetas from './PanelRecetas.vue'
import PanelMedicamentos from './PanelMedicamentos.vue'
import PanelOrdenesExamen from './PanelOrdenesExamen.vue'
import type { Disposition, EpisodioHistorial } from '../types'
import * as api from '../api'
import { cargarCirugias } from '../../hospitalizacion/api'

const { visita, enc, cerrar, cambiarTab, guardarDatosAtencion, guardarHipotesis, guardarDiagnostico, guardarDisposicion, finalizar, reabrir } = useFichaER()
const { professionals } = useProfesionales()
const { imprimirIndicaciones, imprimirResumen } = useImpresionER()
const { abrir: abrirFichaPaciente } = useFichaPaciente()
const { abrirCertificado } = useDocumentos()
const { abrir: abrirIndicaciones } = useIndicaciones()

/** "Ver ficha" de Antecedentes — igual a `closeERFicha();openPatientDetail(patient_id)` de index.html:6618. */
function onVerFicha(): void {
  const pid = visita.value?.patient_id
  if (!pid) return
  cerrar()
  void abrirFichaPaciente(pid)
}

/** Igual a `printERSummary(id)` de index.html:6600 — el mismo resumen que el botón de imprimir de la barra de la ficha. */
async function onImprimirAtencion(): Promise<void> {
  if (!visita.value) return
  const ok = await imprimirResumen(visita.value.id)
  if (!ok) toast('No se pudo cargar la atención', 'err')
}
const { toast } = useNotify()

const motivo = ref(visita.value?.chief_complaint || '')
const profSeleccionado = ref(visita.value?.professional_id || '')
const hipotesis = ref(visita.value?.hypothesis || '')
const diagnostico = ref(visita.value?.diagnosis || '')

watch(visita, (v) => {
  motivo.value = v?.chief_complaint || ''
  profSeleccionado.value = v?.professional_id || ''
  hipotesis.value = v?.hypothesis || ''
  diagnostico.value = v?.diagnosis || ''
})

const esEmergencia = computed(() => visita.value?.triage_level === 1 || visita.value?.triage_level === 2)
// Contadores e historial — en el original (index.html:6624, :6648) los contadores quedaban fijos en 0; acá cuentan de verdad.
const nInterconsultas = ref(0)
const nCirugias = ref(0)
const historial = ref<EpisodioHistorial[]>([])
const COLOR_EPISODIO: Record<EpisodioHistorial['tipo'], string> = { C: '#0f4d3d', U: '#e5674f', H: '#8b5cd6' }

async function cargarResumen(): Promise<void> {
  const v = visita.value
  const e = enc.value
  if (!v || !e) return
  const [ics, cxs, hist] = await Promise.all([api.cargarInterconsultas(e), cargarCirugias(e), api.cargarHistorial(v.patient_id, v.id)])
  nInterconsultas.value = ics.length
  nCirugias.value = cxs.length
  // Igual al mini-historial de `loadERHistorial()` (index.html:6968-6976): todo junto, lo más reciente primero, hasta 25.
  historial.value = [...hist].sort((a, b) => new Date(b.fecha || 0).getTime() - new Date(a.fecha || 0).getTime()).slice(0, 25)
}
onMounted(cargarResumen)
watch(() => visita.value?.id, cargarResumen)

const profParaNotas = computed(() => profSeleccionado.value || visita.value?.professional_id || null)


async function onImprimirIndicaciones(): Promise<void> {
  if (!visita.value) return
  const r = await imprimirIndicaciones(visita.value.id)
  if (!r.ok) toast(r.error || 'No se pudo imprimir', 'err')
}

async function onGuardarDatos(): Promise<void> {
  const ok = await guardarDatosAtencion(motivo.value, profSeleccionado.value || null, visita.value?.triage_level ?? null)
  toast(ok ? 'Datos guardados' : 'No se pudo guardar', ok ? 'ok' : 'err')
}

async function onGuardarHipotesis(): Promise<void> {
  const ok = await guardarHipotesis(hipotesis.value)
  toast(ok ? 'Hipótesis guardada' : 'No se pudo guardar', ok ? 'ok' : 'err')
}

async function onGuardarDiagnostico(): Promise<void> {
  const ok = await guardarDiagnostico(diagnostico.value)
  toast(ok ? 'Diagnóstico guardado' : 'No se pudo guardar', ok ? 'ok' : 'err')
}

async function onCambiarDisposicion(dispo: Disposition): Promise<void> {
  await guardarDisposicion(dispo)
}

async function onFinalizar(): Promise<void> {
  const r = await finalizar()
  toast(r.ok ? 'Atención finalizada' : r.error || 'No se pudo finalizar', r.ok ? 'ok' : 'err')
}

async function onReabrir(): Promise<void> {
  const ok = await reabrir()
  toast(ok ? 'Atención reabierta' : 'No se pudo reabrir', ok ? 'ok' : 'err')
}
</script>

<template>
  <div v-if="visita && enc" class="er-pane">
    <div class="er-alertbar">
      <div class="er-alertbar-l">
        <span class="er-alert-ico">⚠</span>
        <b>PACIENTE DE EMERGENCIA</b>
        <label class="er-toggle"><input type="checkbox" :checked="esEmergencia" disabled /><span class="er-toggle-sl"></span></label>
      </div>
      <div class="er-alertbar-r">
        <button class="er-alertbtn" @click="visita && abrirCertificado(visita.patient_id)">Certificado</button>
        <button class="er-alertbtn" @click="onImprimirAtencion">Imprimir atención</button>
      </div>
    </div>

    <div class="ff-cols">
      <div class="ff-col">
        <div class="panel">
          <div class="panel-h">Datos de la atención</div>
          <div class="panel-c">
            <div class="ant-line"><b>Box:</b> {{ visita.box || 'sin asignar' }} · <b>Prioridad:</b> {{ visita.triage_level ? 'ESI ' + visita.triage_level : 'sin categorizar' }}</div>
            <div class="ant-line u-mt-6"><b>Motivo de consulta:</b> {{ visita.chief_complaint || '—' }}</div>
            <div class="field u-mt-8">
              <label>Médico</label>
              <select v-model="profSeleccionado">
                <option value="">— Sin asignar —</option>
                <option v-for="p in professionals" :key="p.id" :value="p.id">{{ p.name }}</option>
              </select>
            </div>
            <div class="p-add"><button class="btn btn-primary" @click="onGuardarDatos">Guardar datos</button></div>
            <div class="er-times">
              <span>Llegada: <b>{{ fmtDateTime(visita.arrived_at) }}</b></span>
              <span v-if="visita.care_started_at">Atención: <b>{{ fmtDateTime(visita.care_started_at) }}</b></span>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-h">Signos vitales (tomados en categorización)</div>
          <div class="panel-c"><PanelVitales :enc="enc" read-only /></div>
        </div>

        <div class="panel">
          <div class="panel-h">Antecedentes <button class="ph-btn" @click="onVerFicha">Ver ficha</button></div>
          <div class="panel-c">
            <div v-if="visita.patients?.allergies" class="ant-line"><b>Alergias:</b> {{ visita.patients.allergies }}</div>
            <div v-if="visita.patients?.medical_history" class="ant-line"><b>Antecedentes:</b> {{ visita.patients.medical_history }}</div>
            <div v-if="!visita.patients?.allergies && !visita.patients?.medical_history" class="doc-empty">Sin antecedentes en la ficha.</div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-h">Historial médico</div>
          <div class="panel-c">
            <div v-if="!historial.length" class="doc-empty">Sin historial previo.</div>
            <table v-else class="hm-table">
              <tbody>
                <tr v-for="h in historial" :key="h.tipo + h.id">
                  <td><span class="hm-badge" :style="{ background: COLOR_EPISODIO[h.tipo] }" :title="h.tipo === 'C' ? 'Consulta' : h.tipo === 'U' ? 'Urgencia' : 'Hospitalización'">{{ h.tipo }}</span></td>
                  <td class="ht-date">{{ h.fecha ? fmtDate(h.fecha) : '—' }}</td>
                  <td class="ht-med">{{ h.profesional?.name || '—' }}</td>
                  <td>{{ h.diagnostico || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="ff-col">
        <div class="panel">
          <div class="panel-h">Anamnesis</div>
          <div class="panel-c"><PanelNotas :enc="enc" kind="anamnesis" :prof-id="profParaNotas" /></div>
        </div>

        <div class="panel">
          <div class="panel-h">Examen físico</div>
          <div class="panel-c"><PanelNotas :enc="enc" kind="examen_fisico" :prof-id="profParaNotas" /></div>
        </div>

        <div class="panel">
          <div class="panel-h">Hipótesis diagnóstica</div>
          <div class="panel-c">
            <textarea v-model="hipotesis" rows="2" placeholder="Hipótesis diagnóstica…"></textarea>
            <div class="p-add"><button class="btn btn-primary" @click="onGuardarHipotesis">Guardar</button></div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-h u-fila u-entre">Diagnósticos <BotonCie10 v-model="diagnostico" /></div>
          <div class="panel-c">
            <textarea v-model="diagnostico" rows="3" placeholder="Diagnóstico(s)"></textarea>
            <div class="p-add"><button class="btn btn-primary" @click="onGuardarDiagnostico">Guardar</button></div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-h">Evolución</div>
          <div class="panel-c"><PanelNotas :enc="enc" kind="evolucion" :prof-id="profParaNotas" /></div>
        </div>
      </div>

      <div class="ff-col">
        <div class="er-counters">
          <div class="er-counter"><span class="er-counter-l">Interconsultas</span><span class="er-counter-n">{{ nInterconsultas }}</span><button class="er-counter-add" title="Solicitar interconsulta" aria-label="Solicitar interconsulta" @click="cambiarTab('interconsultor')">+</button></div>
          <div class="er-counter"><span class="er-counter-l">Cirugías</span><span class="er-counter-n">{{ nCirugias }}</span></div>
        </div>

        <div class="panel">
          <div class="panel-h">Tratamiento <button class="ph-btn" @click="enc && abrirIndicaciones(enc, 'meds')">Indicar medicamentos</button></div>
          <div class="panel-c">
            <PanelNotas :enc="enc" kind="tratamiento" :prof-id="profParaNotas" />
            <PanelMedicamentos :enc="enc" />
          </div>
        </div>

        <div class="panel">
          <div class="panel-h">Indicaciones de alta <button class="ph-btn" @click="onImprimirIndicaciones">Imprimir</button></div>
          <div class="panel-c"><PanelNotas :enc="enc" kind="indicaciones_alta" :prof-id="profParaNotas" /></div>
        </div>

        <div class="panel">
          <div class="panel-h">Recetas</div>
          <div class="panel-c"><PanelRecetas :enc="enc" /></div>
        </div>

        <div class="panel">
          <div class="panel-h">Órdenes de examen <button class="ph-btn" @click="enc && abrirIndicaciones(enc, 'exams')">+ Agregar / pedir paquete</button></div>
          <div class="panel-c"><PanelOrdenesExamen :enc="enc" /></div>
        </div>

        <div class="panel">
          <div class="panel-h">Destino del paciente</div>
          <div class="panel-c">
            <div class="dest-radios">
              <label v-for="(label, k) in DISPO" :key="k" class="dest-opt">
                <input type="radio" name="ev-dispo-r" :value="k" :checked="visita.disposition === k" @change="onCambiarDisposicion(k as Disposition)" />
                {{ label }}
              </label>
            </div>
            <div class="p-add">
              <button v-if="visita.status !== 'finalizado'" class="btn dm-btn-finalizar" @click="onFinalizar">
                Finalizar atención
              </button>
              <button v-else class="btn" @click="onReabrir">Reabrir atención</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* .btn:hover solo cambia border-color (al mismo --primary) y background: no pisa color. */
.dm-btn-finalizar{border-color:var(--primary);color:var(--primary);font-weight:600}
</style>
