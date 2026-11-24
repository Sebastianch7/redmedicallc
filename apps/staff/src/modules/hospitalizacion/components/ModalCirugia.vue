<script setup lang="ts">
/** "Programar cirugía" / "Editar cirugía" — igual a `openSurgeryModal()`/`saveSurgery()` de index.html:8553-8592. */
import { computed } from 'vue'
import { Modal, useNotify } from '@redmedica/ui-kit'
import type { Encuentro } from '@redmedica/domain-encuentro'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'
import { useCirugias } from '../composables/useCirugias'

const props = defineProps<{ enc: Encuentro }>()
const { professionals } = useProfesionales()
const { modalAbierto, editandoId, form, cerrar, guardar } = useCirugias()
const { toast } = useNotify()

const nombreProfesional = computed(() => professionals.value.find((p) => p.id === form.professionalId)?.name || null)

async function onGuardar(): Promise<void> {
  const r = await guardar(props.enc, nombreProfesional.value)
  if (!r.ok) {
    toast(r.error || 'No se pudo guardar', 'err')
    return
  }
  toast('Cirugía guardada', 'ok')
}
</script>

<template>
  <Modal :open="modalAbierto" :title="editandoId ? 'Editar cirugía' : 'Programar cirugía'" @update:open="cerrar">
    <div class="field"><label>Procedimiento *</label><input v-model="form.procedure" placeholder="Ej: Apendicectomía" /></div>
    <div class="row-2">
      <div class="field">
        <label>Cirujano</label>
        <select v-model="form.professionalId">
          <option value="">— Cirujano —</option>
          <option v-for="p in professionals" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
      </div>
      <div class="field"><label>Anestesia</label><input v-model="form.anesthesia" placeholder="General / regional / local" /></div>
    </div>
    <div class="row-2">
      <div class="field"><label>Fecha programada</label><input v-model="form.fecha" type="date" /></div>
      <div class="field"><label>Hora</label><input v-model="form.hora" type="time" /></div>
    </div>
    <div class="field">
      <label>Estado</label>
      <select v-model="form.status">
        <option value="programada">Programada</option>
        <option value="realizada">Realizada</option>
        <option value="suspendida">Suspendida</option>
      </select>
    </div>
    <div class="field"><label>Hallazgos quirúrgicos (si se realizó)</label><textarea v-model="form.findings" rows="2"></textarea></div>
    <div class="field"><label>Notas</label><input v-model="form.notes" /></div>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrar">Cancelar</button>
      <button class="btn btn-primary" @click="onGuardar">Guardar</button>
    </template>
  </Modal>
</template>
