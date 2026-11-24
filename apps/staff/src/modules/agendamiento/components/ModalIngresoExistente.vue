<script setup lang="ts">
/** "Ingresar paciente a un servicio" — igual a `agAgendar()`/`agIngresarExistente()` de index.html:6271-6387, con el prellenado por solicitud y la auto-resolución de T4.agendamiento.4. */
import { useNotify, Modal } from '@redmedica/ui-kit'
import { titleCase } from '../../../core/titleCase'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'
import { useAgendamiento } from '../composables/useAgendamiento'
import CampoTelefono from '../../../components/CampoTelefono.vue'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { professionals } = useProfesionales()
const { modalExistenteAbierto, pacienteExistente, formExistente, errorExistente, guardandoExistente, cerrarIngresoExistente, ingresarExistente } = useAgendamiento()
const { toast } = useNotify()

function slotMinutesDe(profId: string): number {
  return professionals.value.find((p) => p.id === profId)?.slot_minutes || 15
}

async function onIngresar(): Promise<void> {
  const profId = formExistente.servicio === 'hospitalizacion' ? formExistente.hospProfId : formExistente.profId
  const ok = await ingresarExistente(slotMinutesDe(profId))
  if (!ok) return
  const mensaje =
    formExistente.servicio === 'consulta'
      ? '✓ Cita agendada'
      : formExistente.servicio === 'urgencia'
        ? 'Paciente enviado a Urgencias (sin médico — se asigna al abrir la ficha)'
        : 'Paciente hospitalizado'
  toast(mensaje, 'ok')
}
</script>

<template>
  <Modal :open="modalExistenteAbierto" size="xl" title="Ingresar paciente a un servicio" @update:open="cerrarIngresoExistente">
    <div v-if="pacienteExistente" class="note note-info u-mb-12">
      <b>{{ titleCase(pacienteExistente.name || 'Paciente') }}</b> · C.I. {{ pacienteExistente.document || '—' }}{{ pacienteExistente.phone ? ' · ' + pacienteExistente.phone : '' }}
    </div>

    <div class="field">
      <label>¿A qué servicio ingresa? *</label>
      <select v-model="formExistente.servicio">
        <option value="consulta">Consulta médica (agenda con médico)</option>
        <option value="urgencia">Urgencias</option>
        <option value="hospitalizacion">Hospitalización</option>
      </select>
    </div>

    <template v-if="formExistente.servicio === 'consulta'">
      <div class="row-2">
        <div class="field">
          <label>Médico *</label>
          <select v-model="formExistente.profId">
            <option value="">— Elegí el médico —</option>
            <option v-for="p in professionals" :key="p.id" :value="p.id">{{ titleCase(p.name) }}{{ p.specialty ? ' · ' + p.specialty : '' }}</option>
          </select>
        </div>
        <div class="field"><label>Motivo de consulta</label><input v-model="formExistente.reason" placeholder="Ej: control…" /></div>
      </div>
      <div class="row-2">
        <div class="field"><label>Fecha *</label><input v-model="formExistente.date" type="date" /></div>
        <div class="field"><label>Hora *</label><input v-model="formExistente.time" type="time" /></div>
      </div>
    </template>

    <template v-else-if="formExistente.servicio === 'urgencia'">
      <div class="field"><label>Motivo de consulta / molestia *</label><input v-model="formExistente.erReason" placeholder="Ej: dolor torácico, caída…" /></div>
      <NotaAyuda class="u-mt-8">
        En urgencias <b>no se asigna médico acá</b>. El paciente entra a la lista, la categorizadora lo controla, y el médico que esté libre se asigna solo al abrir la ficha.
      </NotaAyuda>
    </template>

    <template v-else>
      <div class="row-2">
        <div class="field">
          <label>Médico tratante *</label>
          <select v-model="formExistente.hospProfId">
            <option value="">— Elegí el médico —</option>
            <option v-for="p in professionals" :key="p.id" :value="p.id">{{ titleCase(p.name) }}{{ p.specialty ? ' · ' + p.specialty : '' }}</option>
          </select>
        </div>
        <div class="field"><label>Previsión / seguro</label><input v-model="formExistente.insurance" placeholder="FONASA, ISAPRE, particular…" /></div>
      </div>
      <div class="row-2">
        <div class="field"><label>Motivo de ingreso / diagnóstico</label><input v-model="formExistente.hospReason" placeholder="Ej: neumonía…" /></div>
        <div class="field"><label>Pieza / Cama</label><input v-model="formExistente.room" placeholder="Ej: 302 / A" /></div>
      </div>
      <div class="section-label">Familiar responsable</div>
      <div class="row-2">
        <div class="field"><label>Nombre del familiar *</label><input v-model="formExistente.respName" /></div>
        <div class="field"><label>Cédula del familiar</label><input v-model="formExistente.respDoc" /></div>
      </div>
      <div class="row-2">
        <div class="field"><label>Teléfono del familiar *</label><CampoTelefono v-model="formExistente.respPhone" /></div>
        <div class="field"><label>Parentesco</label><input v-model="formExistente.respRelation" placeholder="Hijo/a, esposo/a…" /></div>
      </div>
    </template>

    <div v-if="errorExistente" class="note note-err u-mt-10">{{ errorExistente }}</div>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrarIngresoExistente">Cancelar</button>
      <button class="btn btn-primary" :disabled="guardandoExistente" @click="onIngresar">Ingresar al servicio</button>
    </template>
  </Modal>
</template>
