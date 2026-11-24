<script setup lang="ts">
/** "Ingresar paciente a urgencia" — igual a `openIntake()`/`saveIntake()` de index.html:6537-6580. */
import { useNotify, Modal } from '@redmedica/ui-kit'
import { usePacientes } from '../../pacientes/composables/usePacientes'
import { useIntakeUrgencia } from '../composables/useIntakeUrgencia'
import CampoTelefono from '../../../components/CampoTelefono.vue'
import CampoDocumento from '../../../components/CampoDocumento.vue'

const { pacientes } = usePacientes()
const { abierta, patientId, nuevoAbierto, nuevoNombre, nuevoDoc, nuevoDocTipo, nuevoTelefono, motivo, fecha, hora, error, guardando, cerrar, guardar } = useIntakeUrgencia()
const { toast } = useNotify()

async function onGuardar(): Promise<void> {
  const ok = await guardar()
  if (ok) toast('Paciente ingresado a urgencia', 'ok')
}
</script>

<template>
  <Modal :open="abierta" title="Ingresar paciente a urgencia" @update:open="cerrar">
    <div v-if="error" class="note note-err">{{ error }}</div>
    <div class="field">
      <label>Paciente</label>
      <select v-model="patientId">
        <option value="">— Elegí paciente —</option>
        <option v-for="p in pacientes" :key="p.id" :value="p.id">{{ p.name }}{{ p.document ? ' (' + p.document + ')' : '' }}</option>
      </select>
      <a class="auth-switch itk-nuevo" @click="nuevoAbierto = !nuevoAbierto">+ Registrar paciente nuevo</a>
      <div v-if="nuevoAbierto" class="inline-new">
        <div class="field u-mb-8"><label>Nombre</label><input v-model="nuevoNombre" placeholder="Nombre y apellido" /></div>
        <div class="field u-mb-8"><label>Documento</label><CampoDocumento v-model:numero="nuevoDoc" v-model:tipo="nuevoDocTipo" /></div>
        <div class="field u-m-0"><label>Teléfono</label><CampoTelefono v-model="nuevoTelefono" /></div>
      </div>
    </div>
    <div class="field"><label>Motivo de consulta</label><input v-model="motivo" placeholder="Ej: dolor torácico" /></div>
    <div class="row-2">
      <div class="field"><label>Fecha llegada</label><input v-model="fecha" type="date" /></div>
      <div class="field"><label>Hora llegada</label><input v-model="hora" type="time" /></div>
    </div>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrar">Cancelar</button>
      <button class="btn btn-primary" :disabled="guardando" @click="onGuardar">Ingresar</button>
    </template>
  </Modal>
</template>

<style scoped>
.itk-nuevo{text-align:left;display:block;margin-top:8px}
</style>
