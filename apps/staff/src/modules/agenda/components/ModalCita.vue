<script setup lang="ts">
/**
 * Igual a `openAppointment()` de index.html:3058-3136 — crear/editar una
 * cita, con la tira de estados (`tiraEstados`/`cambiarEstado`, T4.agenda.3)
 * y el aviso de sobrecupo si ya lo es (el sobrecupo en sí, T4.agenda.4, se
 * cubrió en el arrastre). "Realizar atención" depende de módulos que
 * todavía no existen en `apps/staff` (control/urgencia) — queda con un
 * toast en vez de romper. "Iniciar videollamada" sí está conectada
 * (`core/useVideollamada.ts`, mismo Edge Function `video-token` que ya usa
 * `apps/portal` del lado del paciente).
 */
import { computed, ref, watch } from 'vue'
import { Icon, Modal, useNotify } from '@redmedica/ui-kit'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'
import { usePacientes } from '../../pacientes/composables/usePacientes'
import { useModalCita } from '../composables/useModalCita'
import { STATUS } from '../constants'
import { waOpen } from '../../../core/whatsapp'
import { tienePermiso } from '../../../core/roleAccess'
import { useVideollamada } from '../../../core/useVideollamada'
import TiraEstados from './TiraEstados.vue'
import { useRecordarCita } from '../composables/useRecordarCita'
import { useFichaPaciente } from '../../pacientes/composables/useFichaPaciente'
import { useConsulta } from '../../pacientes/composables/useConsulta'
import type { EstadoCita } from '../types'
import CampoTelefono from '../../../components/CampoTelefono.vue'
import CampoDocumento from '../../../components/CampoDocumento.vue'
import { useEstadoStaff } from '../../../core/estado'
import * as apiAgenda from '../api'

const { abierta, citaActual, form, guardando, error, DURATIONS, cerrar, guardar, eliminar, repetir, cambiarEstado } = useModalCita()
const { professionals } = useProfesionales()
const { pacientes, agregarPaciente } = usePacientes()
const { toast } = useNotify()
const { abrir: abrirRecordarCita } = useRecordarCita()
const { entrar: entrarVideollamada } = useVideollamada()
const { abrir: abrirFicha } = useFichaPaciente()
const { abrir: abrirConsulta } = useConsulta()

/** Previsión de la cita: la tarifa sale de los convenios de la clínica (la misma regla que ve el paciente en la app). */
const previsiones = ref<Array<{ codigo: string; nombre: string }>>([])
const tarifa = ref<Awaited<ReturnType<typeof apiAgenda.tarifaConsulta>>>(null)
watch(abierta, async (v) => {
  if (!v || previsiones.value.length) return
  previsiones.value = await apiAgenda.previsionesClinica(useEstadoStaff().org.value?.country_code || 'VE')
})
// Si el paciente ya tiene una previsión anotada en su ficha, se propone esa.
watch(
  () => form.patientId,
  (id) => {
    if (form.prevision || !id) return
    const seguro = (pacientes.value.find((p) => p.id === id)?.insurance || '').trim().toLowerCase()
    const igual = seguro && previsiones.value.find((p) => p.nombre.toLowerCase() === seguro || p.codigo === seguro)
    if (igual) form.prevision = igual.codigo
  }
)
let pedido = 0
watch(
  () => [form.professionalId, form.prevision, abierta.value],
  async () => {
    tarifa.value = null
    if (!abierta.value || !form.prevision || !form.professionalId) return
    const n = ++pedido
    const t = await apiAgenda.tarifaConsulta(form.professionalId, form.prevision)
    if (n === pedido) tarifa.value = t
  },
  { immediate: true }
)

const editando = computed(() => !!citaActual.value)
const atendida = computed(() => editando.value && citaActual.value?.status === 'atendida')
const pacienteSeleccionado = computed(() => pacientes.value.find((p) => p.id === form.patientId) || null)

async function onGuardar(): Promise<void> {
  const ok = await guardar((datos) => agregarPaciente(datos))
  if (ok) toast(editando.value ? 'Cita actualizada' : 'Cita creada', 'ok')
  else if (error.value) toast(error.value, 'err')
}

async function onEliminar(): Promise<void> {
  const ok = await eliminar()
  if (ok) toast('Cita eliminada', 'ok')
}

function onRepetir(): void {
  if (citaActual.value) repetir(citaActual.value)
}

async function onCambiarEstado(estado: EstadoCita): Promise<void> {
  const aplicado = await cambiarEstado(estado)
  if (aplicado) toast(STATUS[aplicado]?.label || 'Estado actualizado', 'ok')
  else if (error.value) toast(error.value, 'err')
}

/** "Perfil"/"Histórico" — igual a `closeModal();openPatientDetail(id, 'ficha'|'historia')` de index.html:3079-3080. */
function onVerPaciente(tab: 'ficha' | 'historia'): void {
  const pid = citaActual.value?.patient_id
  if (!pid) return
  cerrar()
  void abrirFicha(pid, tab)
}

/** "Realizar atención" — igual a `closeModal();openConsultation(patientId, null, apptId)` de index.html:3085. */
function onRealizarAtencion(): void {
  const c = citaActual.value
  if (!c?.patient_id) return
  cerrar()
  void abrirConsulta(c.patient_id, null, c.id)
}

/** Igual a `startVideoCall(citaId)` de index.html:3390: cierra este modal y abre el overlay. */
function onIniciarVideollamada(): void {
  if (!citaActual.value) return
  const id = citaActual.value.id
  cerrar()
  void entrarVideollamada(id)
}

function onRecordarCita(): void {
  if (!citaActual.value) return
  cerrar()
  abrirRecordarCita(citaActual.value)
}
</script>

<template>
  <Modal :open="abierta" size="xl" footer-wrap :title="editando ? 'Información de la cita' : 'Nueva cita'" @update:open="cerrar">
    <div v-if="error" class="note note-err">{{ error }}</div>
    <div v-if="atendida" class="note note-info cita-atendida">
      <b>✓ Cita atendida.</b> La consulta ya se cerró. Podés ver la atención en la historia del paciente.
    </div>

    <div class="field">
      <label>Profesional</label>
      <select v-model="form.professionalId">
        <option v-for="p in professionals" :key="p.id" :value="p.id">{{ p.name }}</option>
      </select>
    </div>
    <div class="field">
      <label>Paciente</label>
      <select v-model="form.patientId">
        <option value="">— Sin paciente —</option>
        <option v-for="p in pacientes" :key="p.id" :value="p.id">{{ p.name }}</option>
      </select>
      <a class="auth-switch cita-registrar" @click="form.nuevoPacienteAbierto = !form.nuevoPacienteAbierto"
        >+ Registrar paciente nuevo</a
      >
      <div v-if="form.nuevoPacienteAbierto" class="inline-new">
        <div class="field cita-campo-nuevo"><label>Nombre del paciente</label><input v-model="form.nuevoPacienteNombre" placeholder="Nombre y apellido" /></div>
        <div class="field cita-campo-nuevo"><label>Documento</label><CampoDocumento v-model:numero="form.nuevoPacienteDoc" v-model:tipo="form.nuevoPacienteDocTipo" /></div>
        <div class="field u-m-0"><label>Teléfono</label><CampoTelefono v-model="form.nuevoPacienteTelefono" /></div>
      </div>
    </div>
    <div v-if="pacienteSeleccionado?.phone" class="field">
      <label>Teléfono del paciente</label>
      <div class="u-fila u-gap-8">
        <input :value="pacienteSeleccionado.phone" readonly class="u-flex-1" />
        <button type="button" class="btn cita-wa" @click="waOpen(pacienteSeleccionado!.phone)">
          <Icon name="whatsapp" /> WhatsApp
        </button>
      </div>
    </div>

    <div class="row-2">
      <div class="field"><label>Fecha</label><input v-model="form.date" type="date" /></div>
      <div class="field"><label>Hora</label><input v-model="form.time" type="time" /></div>
    </div>
    <div class="field">
      <label>Duración</label>
      <select v-model.number="form.duracion">
        <option v-for="d in [...new Set([...DURATIONS, form.duracion])].sort((a, b) => a - b)" :key="d" :value="d">{{ d }} min</option>
      </select>
    </div>

    <TiraEstados v-if="editando && citaActual" :cita="citaActual" @cambiar="onCambiarEstado" />
    <div v-if="editando && citaActual?.sobrecupo" class="note note-info cita-sobrecupo">
      <b>⊕ Sobrecupo.</b> {{ citaActual.sobrecupo_motivo || 'Sin motivo registrado.' }}
    </div>
    <div v-if="editando && citaActual?.status === 'anulada' && citaActual?.cancel_reason" class="note note-err u-mb-12">
      <b>Anulada.</b> {{ citaActual.cancel_reason }}
    </div>

    <div class="field"><label>Motivo</label><input v-model="form.motivo" placeholder="Ej: Control, primera consulta…" /></div>
    <div class="row-2">
      <div class="field">
        <label>Previsión</label>
        <select v-model="form.prevision">
          <option value="">— Sin indicar —</option>
          <option v-for="p in previsiones" :key="p.codigo" :value="p.codigo">{{ p.nombre }}</option>
        </select>
      </div>
      <div class="field">
        <label>Tarifa de la consulta</label>
        <div class="tarifa-cita" :class="{ conv: tarifa?.convenio && !tarifa?.sin_tarifa }">
          <template v-if="!form.prevision">—</template>
          <template v-else-if="!tarifa">Calculando…</template>
          <template v-else-if="tarifa.precio == null">Sin precio cargado</template>
          <template v-else>
            <b>{{ tarifa.moneda }} {{ Number(tarifa.precio).toLocaleString('es') }}</b>
            <span>{{ tarifa.convenio ? (tarifa.sin_tarifa ? 'convenio sin tarifa: particular' : 'por convenio') : form.prevision === 'particular' ? 'particular' : 'sin convenio: particular' }}</span>
          </template>
        </div>
      </div>
    </div>
    <div class="field"><label>Sala / Box (opcional)</label><input v-model="form.sala" placeholder="Ej: Box 2" /></div>
    <div class="field">
      <label>Tipo de consulta</label>
      <div class="ctype-pick">
        <button type="button" class="ctype-btn" :class="{ sel: !form.esTele }" @click="form.esTele = false"><Icon name="clinica" /> Presencial</button>
        <button type="button" class="ctype-btn" :class="{ sel: form.esTele }" @click="form.esTele = true"><Icon name="video" /> Telemática (videollamada)</button>
      </div>
      <div v-if="form.esTele" class="u-mt-10">
        <div v-if="editando && citaActual?.is_telemedicine" class="note note-info u-m-0">
          <b>Videollamada de la cita:</b>
          <div class="u-fs-12 u-tenue u-mt-4">
            La sala abre 15 minutos antes y se cierra 2 horas después. Entran el profesional y el paciente, nadie más.
          </div>
          <div class="cita-video-acciones">
            <button type="button" class="btn btn-primary cita-btn-chico" @click="onIniciarVideollamada">
              <Icon name="video" /> Iniciar videollamada
            </button>
          </div>
        </div>
        <div v-else class="note note-info u-m-0">Al guardar, se genera la videollamada (gratis) para enviarle al paciente por WhatsApp e iniciarla desde acá.</div>
      </div>
    </div>
    <div class="field"><label>Notas (opcional)</label><textarea v-model="form.notas" rows="2"></textarea></div>

    <template #footer>
      <button v-if="editando && citaActual?.patient_id" class="btn btn-ghost" @click="onVerPaciente('ficha')">Perfil</button>
      <button v-if="editando && citaActual?.patient_id" class="btn btn-ghost" @click="onVerPaciente('historia')">Histórico</button>
      <button v-if="editando" class="btn btn-ghost" @click="onRepetir">Repetir</button>
      <button
        v-if="editando && citaActual?.patient_id && !atendida"
        class="btn btn-ghost cita-recordar"
        @click="onRecordarCita"
      >
        <Icon name="campana" /> Recordarle la cita
      </button>
      <button v-if="editando && tienePermiso('agenda_eliminar')" class="btn btn-danger" @click="onEliminar">Eliminar</button>
      <div class="spacer"></div>
      <button v-if="editando && citaActual?.patient_id && !atendida" class="btn btn-primary" @click="onRealizarAtencion">
        Realizar atención
      </button>
      <button class="btn btn-ghost" @click="cerrar">Cancelar</button>
      <button class="btn btn-primary" :disabled="guardando" @click="onGuardar">{{ editando ? 'Guardar' : 'Crear cita' }}</button>
    </template>
  </Modal>
</template>

<style scoped>
/* .btn:hover / .btn-ghost:hover (0,2,0) pisan fondo/borde/color: por eso .btn.cita-wa y .btn.cita-recordar */
.cita-atendida{margin-bottom:12px;border-color:#bcd2c9;background:#e7f0ec}
.cita-registrar{text-align:left;display:block;margin-top:8px}
.cita-campo-nuevo{margin-bottom:8px}
.btn.cita-wa{background:#25d366;color:#fff;border:none;padding:8px 12px}
.cita-sobrecupo{background:#fff4d6;border-color:#f0d089;color:#8a5300;margin-bottom:12px}
.cita-video-acciones{margin-top:10px;display:flex;gap:8px;flex-wrap:wrap}
.cita-btn-chico{padding:5px 12px}
.btn.cita-recordar{color:#1c7a4a;border-color:#8fd0a8}
.tarifa-cita {
  min-height: 38px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 4px 10px;
  border: 1px dashed var(--border);
  border-radius: var(--radius-sm);
  font-size: 13px;
  color: var(--ink-soft);
}
.tarifa-cita b {
  color: var(--ink);
  font-size: 14px;
}
.tarifa-cita.conv {
  border-style: solid;
  border-color: var(--primary);
  background: var(--primary-tint);
}
</style>
