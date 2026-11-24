<script setup lang="ts">
/** "Consentimiento de tratamiento de datos" — igual a `consDatosAbrir()` de index.html:4750-4782. */
import { Modal } from '@redmedica/ui-kit'
import { CONS_ALCANCE, CONS_MEDIO } from '../../administracion/constants'
import { useConsentimientoDatosPaciente } from '../composables/useConsentimientoDatosPaciente'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { modalAbierto, form, guardando, cerrarModal, guardar } = useConsentimientoDatosPaciente()
</script>

<template>
  <Modal :open="modalAbierto" title="Consentimiento de tratamiento de datos" @update:open="cerrarModal">
    <NotaAyuda class="u-mb-14">
      Esto <b>no</b> es el consentimiento de un procedimiento. Es el permiso del paciente para que esta institución trate y comparta su información.<br />
      <b>Acá no se firma:</b> se registra que el documento ya está firmado y archivado. La firma vale solo para esta institución.
    </NotaAyuda>
    <div class="field">
      <label>Qué autorizó a compartir</label>
      <select v-model="form.alcance">
        <option v-for="(v, k) in CONS_ALCANCE" :key="k" :value="k">{{ v.t }} — {{ v.d }}</option>
      </select>
    </div>
    <div class="field">
      <label>Cómo firmó</label>
      <select v-model="form.medio">
        <option v-for="(v, k) in CONS_MEDIO" :key="k" :value="k">{{ v }}</option>
      </select>
    </div>
    <div class="row-2">
      <div class="field"><label>Versión del documento</label><input v-model="form.version" placeholder="Ej: CI-PACIENTE-2026.1" /></div>
      <div class="field"><label>Fecha de firma</label><input v-model="form.fecha" type="date" /></div>
    </div>
    <div class="field"><label>Quién firmó</label><input v-model="form.firmante" /></div>
    <div class="field"><label>Si no firmó el paciente, quién es <span class="u-fw4 u-suave">(opcional)</span></label><input v-model="form.parentesco" placeholder="Ej: madre, tutor legal" /></div>
    <div class="field"><label>Dónde está el documento <span class="u-fw4 u-suave">(opcional)</span></label><input v-model="form.documento" placeholder="Ej: Escaneado en la ficha, folio 88" /></div>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrarModal">Cancelar</button>
      <button class="btn btn-primary" :disabled="guardando" @click="guardar">Registrar</button>
    </template>
  </Modal>
</template>
