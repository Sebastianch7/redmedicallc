<script setup lang="ts">
/** "Antecedentes médicos del paciente" — igual a `openMedAntecedentes()` de index.html:4993-5006. */
import { Modal } from '@redmedica/ui-kit'
import { useAntecedentesMedicos } from '../composables/useAntecedentesMedicos'

const emit = defineEmits<{ guardado: [medicalHistory: string | null, allergies: string | null] }>()
const { modalAbierto, form, guardando, cerrar, guardar } = useAntecedentesMedicos()

async function onGuardar(): Promise<void> {
  const r = await guardar()
  if (r.ok) emit('guardado', r.medicalHistory, r.allergies)
}
</script>

<template>
  <Modal :open="modalAbierto" title="Antecedentes médicos del paciente" @update:open="cerrar">
    <div class="field"><label>Antecedentes personales / patológicos</label><textarea v-model="form.medicalHistory" rows="6" placeholder="Enfermedades previas, cirugías, tratamientos crónicos, antecedentes familiares…"></textarea></div>
    <div class="field"><label>Alergias</label><textarea v-model="form.allergies" rows="2" placeholder="Medicamentos, alimentos… (o escribí 'niega')"></textarea></div>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrar">Cancelar</button>
      <button class="btn btn-primary" :disabled="guardando" @click="onGuardar">Guardar antecedentes</button>
    </template>
  </Modal>
</template>
