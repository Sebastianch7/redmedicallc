<script setup lang="ts">
/** "Consentimiento firmado" — igual a `consAbrir()`/`consGuardar()` de index.html:9969-10016. */
import { Modal, useNotify } from '@redmedica/ui-kit'
import { CONS_ALCANCE, CONS_MEDIO } from '../constants'
import { usePortalAccesos } from '../composables/usePortalAccesos'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { modalConsentimientoAbierto, linkActivo, formConsentimiento, cerrarConsentimiento, guardarConsentimiento } = usePortalAccesos()
const { toast } = useNotify()

const hoy = new Date().toISOString().slice(0, 10)

async function onGuardar(): Promise<void> {
  const r = await guardarConsentimiento()
  if (!r.ok) {
    toast(r.error || 'No se pudo guardar', 'err')
    return
  }
  toast('Consentimiento registrado', 'ok')
}
</script>

<template>
  <Modal :open="modalConsentimientoAbierto" :title="linkActivo?.nombre ? `Consentimiento firmado · ${linkActivo.nombre}` : 'Consentimiento firmado'" @update:open="cerrarConsentimiento">
    <NotaAyuda class="u-mb-14">
      El paciente firma con <b>esta institución</b>. Si mañana se atiende en otra clínica, allá tiene que firmar de nuevo: esta firma no se traslada.<br />
      <b>Acá no se firma.</b> Se registra que el documento ya está firmado y archivado.
    </NotaAyuda>
    <div class="field">
      <label>Qué autorizó a compartir</label>
      <select v-model="formConsentimiento.alcance">
        <option v-for="(v, k) in CONS_ALCANCE" :key="k" :value="k">{{ v.t }} — {{ v.d }}</option>
      </select>
    </div>
    <div class="field">
      <label>Cómo firmó</label>
      <select v-model="formConsentimiento.medio">
        <option v-for="(v, k) in CONS_MEDIO" :key="k" :value="k">{{ v }}</option>
      </select>
    </div>
    <div class="field"><label>Versión del documento</label><input v-model="formConsentimiento.version" placeholder="Ej: CI-PACIENTE-2026.1" /></div>
    <div class="field"><label>Fecha de firma</label><input v-model="formConsentimiento.fecha" type="date" :max="hoy" /></div>
    <div class="field"><label>Quién firmó</label><input v-model="formConsentimiento.firmante" placeholder="Nombre y apellido" /></div>
    <div class="field"><label>Si no firmó el propio paciente, quién es <span class="u-fw4 u-suave">(opcional)</span></label><input v-model="formConsentimiento.parentesco" placeholder="Ej: madre, tutor legal, representante" /></div>
    <div class="field"><label>Dónde está el documento <span class="u-fw4 u-suave">(opcional)</span></label><input v-model="formConsentimiento.documento" placeholder="Ej: Escaneado en la ficha, folio 88" /></div>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrarConsentimiento">Cancelar</button>
      <button class="btn btn-primary" @click="onGuardar">Registrar consentimiento</button>
    </template>
  </Modal>
</template>
