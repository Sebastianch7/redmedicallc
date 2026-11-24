<script setup lang="ts">
/**
 * "Editor de consulta" (T4.pac.5) — igual a `openConsultation()` de
 * index.html:4855-4958. Ver el docblock de `useConsulta.ts` para el
 * alcance exacto (qué se migró y qué queda `pendiente()`).
 */
import { computed, ref } from 'vue'
import { Icon, Modal, useNotify } from '@redmedica/ui-kit'
import { ageFromBirthdate, fmtDate } from '@redmedica/date-utils'
import type { EncuentroDocumento } from '@redmedica/domain-encuentro'
import { useEstadoStaff } from '../../../core/estado'
import { can } from '../../../core/roleAccess'
import { imprimirEnPapel } from '../../../core/imprimir'
import { inicialesPaciente } from '../helpers'
import { useConsulta } from '../composables/useConsulta'
import { useFichaPaciente } from '../composables/useFichaPaciente'
import { useAntecedentesMedicos } from '../composables/useAntecedentesMedicos'
import { useExamenesResultados } from '../composables/useExamenesResultados'
import { tratamientoHtml } from '../impresionTratamiento'
import ModalAntecedentesMedicos from './ModalAntecedentesMedicos.vue'
import ModalExamenesResultados from './ModalExamenesResultados.vue'
import BotonCie10 from '../../../components/BotonCie10.vue'
import PanelRecetas from '../../urgencia/components/PanelRecetas.vue'
import { useAgenda } from '../../agenda/composables/useAgenda'
import { useDocumentos } from '../../documentos/composables/useDocumentos'
import { useIndicaciones } from '../../indicaciones/composables/useIndicaciones'
import PanelOrdenesExamen from '../../urgencia/components/PanelOrdenesExamen.vue'

const { abierta, patientId, paciente, consultId, apptId, editando, previas, cargando, guardando, form, imc, abrir, cerrar, guardar, eliminar, actualizarAntecedentes } = useConsulta()
const { org, userName, userSpecialty, userLicense, myProfId } = useEstadoStaff()
const { abrir: abrirFicha } = useFichaPaciente()
const { abrir: abrirAntecedentes } = useAntecedentesMedicos()
const { abrir: abrirExamenes } = useExamenesResultados()
const { toast } = useNotify()
const { cargarCitas } = useAgenda()

/** Igual a `openRxEditor(patientId, consultId)`/`openExamEditor(patientId, consultId)` de index.html: recetas y órdenes quedan ligadas a esta consulta (`consultation_id`) y llegan al portal del paciente. */
const encConsulta = computed<EncuentroDocumento | null>(() =>
  consultId.value && patientId.value ? { kind: 'consulta', id: consultId.value, patientId: patientId.value, professionalId: myProfId.value } : null
)

const edad = computed(() => (paciente.value?.birthdate ? ageFromBirthdate(paciente.value.birthdate) : null))
const antecedentesTexto = computed(() => [paciente.value?.medical_history, paciente.value?.allergies ? 'Alergias: ' + paciente.value.allergies : ''].filter(Boolean).join('\n'))

const { abrirCertificado, abrirConsentimiento } = useDocumentos()
const { abrir: abrirIndicaciones } = useIndicaciones()
const bloqueOrdenes = ref<HTMLElement | null>(null)

/**
 * "Solicitar exámenes" — en el original abría `openExamEditor(patientId,
 * consultId)`. Acá las órdenes de la consulta se cargan en el bloque
 * "Órdenes de examen" de esta misma pantalla: el botón lleva hasta ahí.
 */
function onSolicitarExamenes(): void {
  if (!consultId.value) {
    toast('Guardá la consulta para poder solicitar exámenes.', 'info')
    return
  }
  bloqueOrdenes.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

/**
 * Igual al `close-x`/"Volver" de `openConsultation()`: vuelve a la ficha en la pestaña Historia.
 * `cerrar()` desmonta este editor antes de reabrir la ficha — como `Modal` vive detrás de un
 * `Teleport` y `abierta` es un `ref` singleton, saltar el cierre dejaba un overlay fantasma
 * apilado encima de `ModalFichaPaciente` (bug real detectado con Playwright contra el backend).
 */
function volver(): void {
  const pid = paciente.value?.id
  cerrar()
  if (pid) void abrirFicha(pid, 'historia')
}

async function onGuardar(): Promise<void> {
  const r = await guardar()
  toast(r.ok ? 'Consulta guardada' : r.error || 'No se pudo guardar', r.ok ? 'ok' : 'err')
}

/** "Guardar e ir a agenda ✓" — igual a `c-finalize` de index.html:4905/:5004-5009: cierra la cita como atendida y vuelve a la agenda. */
async function onGuardarYFinalizar(): Promise<void> {
  const r = await guardar(true)
  if (!r.ok) {
    toast(r.error || 'No se pudo guardar', 'err')
    return
  }
  toast('✓ Atención finalizada', 'ok')
  cerrar()
  void cargarCitas()
}

async function onEliminar(): Promise<void> {
  const pid = paciente.value?.id
  await eliminar()
  if (pid) void abrirFicha(pid, 'historia')
}

function onVerAntecedentes(): void {
  if (paciente.value) abrirAntecedentes(paciente.value.id, paciente.value.medical_history || '', paciente.value.allergies || '')
}

function onAntecedentesGuardados(medicalHistory: string | null, allergies: string | null): void {
  actualizarAntecedentes(medicalHistory, allergies)
}

function onVerExamenes(): void {
  if (paciente.value) void abrirExamenes(paciente.value.id)
}

/** Igual a `onclick="openConsultation('${patientId}','${x.id}')"` de una consulta previa, index.html:4870. */
function onVerPrevia(id: string): void {
  if (patientId.value) void abrir(patientId.value, id)
}

/** Igual a `printTratamiento()` de index.html:2185-2199. */
function onImprimirTratamiento(): void {
  if (!form.indications.trim()) {
    toast('Escribí el tratamiento antes de imprimir', 'err')
    return
  }
  if (!paciente.value) return
  imprimirEnPapel(
    tratamientoHtml(
      {
        paciente: { name: paciente.value.name, document: paciente.value.document, birthdate: paciente.value.birthdate },
        organizacion: { name: org.value?.name, address: org.value?.address, phone: org.value?.phone, rif: org.value?.rif },
        userName: userName.value,
        userSpecialty: userSpecialty.value,
        userLicense: userLicense.value,
      },
      form.indications
    )
  )
}

</script>

<template>
  <Modal :open="abierta" full :title="editando ? 'Atención médica' : 'Nueva atención'" @update:open="volver">
    <div v-if="cargando" class="doc-empty">Cargando…</div>
    <template v-else-if="paciente">
      <div class="pt-banner">
        <div class="ptb-card">
          <div class="ptb-cardhead">
            <div class="ptb-avatar">{{ inicialesPaciente(paciente.name) }}</div>
            <div class="ptb-info">
              <div class="ptb-name">{{ paciente.name }} <span v-if="edad != null">({{ edad }} años)</span></div>
              <div class="mc-ci"><b>C.I.:</b> {{ paciente.document || '—' }}</div>
            </div>
            <button class="ptb-btn mc-btn-antec" @click="onVerAntecedentes">Ver y editar ⚙</button>
          </div>
          <div class="ptb-meta">
            <span v-if="edad != null"><b>Edad:</b> {{ edad }} años</span>
            <span v-if="paciente.phone"><b>Tel:</b> {{ paciente.phone }}</span>
            <span v-if="paciente.email"><b>Correo:</b> {{ paciente.email }}</span>
            <span v-if="paciente.address" class="mc-direccion"><b>Dirección:</b> {{ paciente.address }}</span>
          </div>
        </div>
        <div class="ptb-antec">
          <div class="ptb-antec-h">Antecedentes personales</div>
          <div class="ptb-antec-body">{{ antecedentesTexto || 'Sin antecedentes cargados en la ficha.' }}</div>
        </div>
      </div>

      <div class="consult-tools">
        <button class="ct-btn" @click="onVerExamenes"><span><Icon name="lab" :size="16" /></span> Ver exámenes y resultados</button>
        <button class="ct-btn" @click="onSolicitarExamenes"><span><Icon name="gota" :size="16" /></span> Solicitar exámenes</button>
        <button class="ct-btn" @click="patientId && abrirCertificado(patientId, { dx: form.diagnosis, consultationId: consultId })"><span><Icon name="documento" :size="16" /></span> Certificado</button>
        <button class="ct-btn" @click="patientId && abrirConsentimiento(patientId)"><span><Icon name="firma" :size="16" /></span> Consentimiento</button>
      </div>

      <div class="consult-layout">
        <aside class="consult-side">
          <div class="consult-side-h">{{ paciente.name }}</div>
          <div v-if="paciente.allergies" class="cs-alert"><b>⚠ Alergias:</b> {{ paciente.allergies }}</div>
          <div v-if="paciente.medical_history" class="cs-antec"><b>Antecedentes:</b> {{ paciente.medical_history }}</div>
          <div class="cs-label">Consultas previas ({{ previas.length }})</div>
          <div class="cs-list">
            <div v-if="!previas.length" class="doc-empty mc-sin-previas">Sin consultas previas.</div>
            <div v-for="c in previas" :key="c.id" class="cs-item" @click="onVerPrevia(c.id)">
              <div class="cs-date">{{ fmtDate(c.consulted_at) }}</div>
              <div class="cs-dx">{{ c.diagnosis || 'Sin diagnóstico' }}</div>
              <div v-if="c.reason" class="cs-reason">{{ c.reason }}</div>
            </div>
          </div>
        </aside>

        <div class="consult-main">
          <div class="field"><label>Motivo de consulta</label><input v-model="form.reason" placeholder="Ej: dolor abdominal de 3 días" /></div>
          <div class="field"><label>Enfermedad actual / anamnesis</label><textarea v-model="form.anamnesis" rows="5" placeholder="Historia de la enfermedad actual, evolución de los síntomas, revisión por sistemas…"></textarea></div>

          <div class="field">
            <label>Signos vitales</label>
            <div class="vitals-row">
              <div class="vit"><span>Peso</span><input v-model="form.weightKg" type="number" step="0.1" inputmode="decimal" placeholder="kg" /></div>
              <div class="vit"><span>Talla</span><input v-model="form.heightCm" type="number" step="1" inputmode="numeric" placeholder="cm" /></div>
              <div class="vit"><span>P. arterial</span><input v-model="form.bloodPressure" placeholder="120/80" /></div>
              <div class="vit"><span>Pulso</span><input v-model="form.heartRate" type="number" inputmode="numeric" placeholder="lpm" /></div>
              <div class="vit"><span>Temp.</span><input v-model="form.temperatureC" type="number" step="0.1" inputmode="decimal" placeholder="°C" /></div>
              <div class="vit">
                <span>IMC</span>
                <div class="imc-box" :data-cat="imc?.categoria">{{ imc ? `${imc.valor} ${imc.texto}` : '—' }}</div>
              </div>
            </div>
          </div>
          <div class="field"><label>Examen físico</label><textarea v-model="form.physicalExam" rows="4" placeholder="Hallazgos del examen físico…"></textarea></div>
          <div class="field"><label class="u-fila u-entre">Impresión diagnóstica / Diagnóstico <BotonCie10 v-model="form.diagnosis" /></label><textarea v-model="form.diagnosis" rows="3" placeholder="Diagnóstico / impresión diagnóstica (CIE-10)"></textarea></div>
          <div class="field">
            <label class="u-fila u-entre">
              Tratamiento e indicaciones
              <button type="button" class="btn btn-primary mc-btn-recipe" @click="onImprimirTratamiento"><Icon name="imprimir" :size="14" /> Imprimir como récipe</button>
            </label>
            <textarea v-model="form.indications" rows="4" placeholder="Escribí acá el tratamiento y las indicaciones. Con el botón de arriba se imprime directo como récipe con tu membrete y firma."></textarea>
          </div>

          <template v-if="encConsulta">
            <div class="section-label">Recetas y órdenes</div>
            <button class="btn btn-primary mc-btn-indicar" @click="abrirIndicaciones(encConsulta, 'todo')">
              <Icon name="mas" :size="16" /> Indicar medicamentos, laboratorio e imágenes
            </button>
            <div class="doc-block">
              <div class="doc-block-head"><div class="dbh-title">Recetas de medicamentos</div></div>
              <PanelRecetas :enc="encConsulta" />
            </div>
            <div class="doc-block">
              <div class="doc-block-head"><div class="dbh-title">Órdenes de examen</div></div>
              <div ref="bloqueOrdenes"></div>
              <PanelOrdenesExamen :enc="encConsulta" />
            </div>
          </template>
          <div v-else class="note note-info">Guardá la consulta para poder emitir recetas y órdenes de examen.</div>
        </div>
      </div>
    </template>

    <template #footer>
      <button v-if="editando && can('eliminar')" class="btn btn-danger" @click="onEliminar">Eliminar</button>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="volver">Volver</button>
      <button v-if="apptId" class="btn btn-primary" :disabled="guardando" @click="onGuardarYFinalizar">Guardar e ir a agenda ✓</button>
      <button class="btn mc-btn-guardar" :disabled="guardando" @click="onGuardar">{{ editando ? 'Guardar' : 'Guardar consulta' }}</button>
    </template>
  </Modal>

  <ModalAntecedentesMedicos @guardado="onAntecedentesGuardados" />
  <ModalExamenesResultados />
</template>

<style scoped>
.mc-ci{font-size:12.5px;opacity:.9;margin-top:2px}
.mc-btn-antec{margin-left:auto}
.mc-direccion{flex-basis:100%}
.mc-sin-previas{font-size:12.5px;padding:14px 0}
.mc-btn-recipe{padding:4px 12px;font-size:12.5px}
.mc-btn-indicar{width:100%;margin-bottom:12px;padding:11px}
/* .btn.: .btn:hover (0,2,0) pisaba fondo y borde */
.btn.mc-btn-guardar{background:#2e9e57;color:#fff;border:none}
</style>
