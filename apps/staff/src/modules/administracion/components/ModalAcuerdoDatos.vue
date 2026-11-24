<script setup lang="ts">
/** "Acuerdo de tratamiento de datos" — igual a `acuerdoAbrir()`/`acuerdoGuardar()`/`acuerdoRevocar()` de index.html:9913-9967. */
import { computed } from 'vue'
import { Modal, useNotify } from '@redmedica/ui-kit'
import { useEstadoStaff } from '../../../core/estado'
import { usePortalAccesos } from '../composables/usePortalAccesos'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { orgName } = useEstadoStaff()
const { modalAcuerdoAbierto, formAcuerdo, acuerdo, cerrarAcuerdo, guardarAcuerdo, revocarAcuerdo } = usePortalAccesos()
const { toast } = useNotify()

const hoy = new Date().toISOString().slice(0, 10)
const institucion = computed(() => orgName.value || 'la institución')

async function onGuardar(): Promise<void> {
  const r = await guardarAcuerdo()
  if (!r.ok) {
    toast(r.error || 'No se pudo guardar', 'err')
    return
  }
  toast('Acuerdo registrado', 'ok')
}

/** Igual a `acuerdoRevocar()` de index.html:9959-9966 (`prompt()` nativo). */
async function onRevocar(): Promise<void> {
  const motivo = prompt('¿Por qué se revoca el acuerdo?\n\nOjo: al revocarlo, ningún paciente podrá ver la información de esta institución hasta que se registre un acuerdo nuevo.')
  if (motivo === null) return
  const r = await revocarAcuerdo(motivo || 'Sin motivo indicado')
  if (!r.ok) {
    toast(r.error || 'No se pudo revocar', 'err')
    return
  }
  toast('Acuerdo revocado', 'ok')
}
</script>

<template>
  <Modal :open="modalAcuerdoAbierto" title="Acuerdo de tratamiento de datos" @update:open="cerrarAcuerdo">
    <NotaAyuda class="u-mb-14">
      Este es el contrato entre <b>{{ institucion }}</b> y RedMédica. Sin él, la plataforma no puede mostrar información clínica de esta institución a ningún paciente.<br />
      <b>Acá no se firma nada.</b> Se registra que el contrato ya está firmado y archivado. Si todavía no lo firmaste, no completes esto.
    </NotaAyuda>
    <div class="field"><label>Versión del contrato</label><input v-model="formAcuerdo.version" placeholder="Ej: RM-DPA-2026.1" /></div>
    <div class="field"><label>Fecha de firma</label><input v-model="formAcuerdo.fecha" type="date" :max="hoy" /></div>
    <div class="field"><label>Quién firmó por la institución</label><input v-model="formAcuerdo.firmante" placeholder="Nombre y apellido" /></div>
    <div class="field"><label>Cargo</label><input v-model="formAcuerdo.cargo" placeholder="Ej: Director Médico" /></div>
    <div class="field"><label>Dónde está el documento <span class="u-fw4 u-suave">(opcional)</span></label><input v-model="formAcuerdo.documento" placeholder="Ej: Carpeta legal, archivador 2, folio 14" /></div>

    <template #footer>
      <button v-if="acuerdo.firmado" class="btn btn-ghost acu-revocar" @click="onRevocar">Revocar acuerdo</button>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrarAcuerdo">Cancelar</button>
      <button class="btn btn-primary" @click="onGuardar">Registrar</button>
    </template>
  </Modal>
</template>

<style scoped>
/* .btn delante: le gana a .btn-ghost:hover, como el style en línea */
.btn.acu-revocar{color:#a11}
</style>
