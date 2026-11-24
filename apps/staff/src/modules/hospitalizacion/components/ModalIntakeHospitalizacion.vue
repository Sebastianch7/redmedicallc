<script setup lang="ts">
/** "Ingresar paciente (hospitalización)" — igual a `openIngreso()`/`saveIngreso()` de index.html:8147-8198. */
import { useNotify, Modal } from '@redmedica/ui-kit'
import { usePacientes } from '../../pacientes/composables/usePacientes'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'
import { useIntakeHospitalizacion } from '../composables/useIntakeHospitalizacion'
import CampoTelefono from '../../../components/CampoTelefono.vue'
import CampoDocumento from '../../../components/CampoDocumento.vue'

const { pacientes } = usePacientes()
const { professionals } = useProfesionales()
const { abierta, patientId, nuevoAbierto, nuevoNombre, nuevoDoc, nuevoDocTipo, nuevoTelefono, professionalId, room, bed, reason, diagnosis, fecha, hora, error, guardando, cerrar, guardar } = useIntakeHospitalizacion()
const { toast } = useNotify()

async function onGuardar(): Promise<void> {
  const ok = await guardar()
  if (ok) toast('Paciente hospitalizado', 'ok')
}
</script>

<template>
  <Modal :open="abierta" title="Ingresar paciente (hospitalización)" @update:open="cerrar">
    <div v-if="error" class="note note-err">{{ error }}</div>
    <div class="field">
      <label>Paciente</label>
      <select v-model="patientId">
        <option value="">— Elegí paciente —</option>
        <option v-for="p in pacientes" :key="p.id" :value="p.id">{{ p.name }}{{ p.document ? ' (' + p.document + ')' : '' }}</option>
      </select>
      <a class="auth-switch int-nuevo" @click="nuevoAbierto = !nuevoAbierto">+ Registrar paciente nuevo</a>
      <div v-if="nuevoAbierto" class="inline-new">
        <div class="field u-mb-8"><label>Nombre</label><input v-model="nuevoNombre" placeholder="Nombre y apellido" /></div>
        <div class="field u-mb-8"><label>Documento</label><CampoDocumento v-model:numero="nuevoDoc" v-model:tipo="nuevoDocTipo" /></div>
        <div class="field u-m-0"><label>Teléfono</label><CampoTelefono v-model="nuevoTelefono" /></div>
      </div>
    </div>
    <div class="field">
      <label>Médico tratante</label>
      <select v-model="professionalId">
        <option value="">— Sin asignar —</option>
        <option v-for="p in professionals" :key="p.id" :value="p.id">{{ p.name }}</option>
      </select>
    </div>
    <div class="row-2">
      <div class="field"><label>Pieza</label><input v-model="room" placeholder="Ej: 401" /></div>
      <div class="field"><label>Cama</label><input v-model="bed" placeholder="Ej: 2" /></div>
    </div>
    <div class="field"><label>Motivo de ingreso</label><input v-model="reason" /></div>
    <div class="field"><label>Diagnóstico</label><input v-model="diagnosis" /></div>
    <div class="row-2">
      <div class="field"><label>Fecha ingreso</label><input v-model="fecha" type="date" /></div>
      <div class="field"><label>Hora</label><input v-model="hora" type="time" /></div>
    </div>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrar">Cancelar</button>
      <button class="btn btn-primary" :disabled="guardando" @click="onGuardar">Ingresar</button>
    </template>
  </Modal>
</template>

<style scoped>
.int-nuevo{text-align:left;display:block;margin-top:8px}
</style>
