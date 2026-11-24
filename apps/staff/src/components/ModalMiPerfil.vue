<script setup lang="ts">
/** Igual a `openMyProfile()`/`saveMyProfile()` de index.html:1904-1930. */
import { computed, watch } from 'vue'
import { Modal, useNotify } from '@redmedica/ui-kit'
import { useMiPerfil } from '../core/useMiPerfil'
import { useProfesionales } from '../modules/profesionales/composables/useProfesionales'
import NotaAyuda from './NotaAyuda.vue'
import { useEstadoStaff } from '../core/estado'
import { tienePermiso } from '../core/roleAccess'

const { abierto, nombre, documento, especialidad, licencia, profesionalId, guardando, cerrar, guardar } = useMiPerfil()
const { professionals, cargarProfesionales } = useProfesionales()
const { toast } = useNotify()
const { myProfId } = useEstadoStaff()

/** Una vez vinculada, la ficha la cambia la dirección (desde Usuarios): si no, cualquiera podría publicar a nombre de otro médico. */
const fichaBloqueada = computed(() => !!myProfId.value && !tienePermiso('usuarios_gestionar') && !tienePermiso('profesionales_gestionar'))

watch(abierto, (v) => {
  if (v && !professionals.value.length) void cargarProfesionales()
})

async function onGuardar(): Promise<void> {
  const r = await guardar()
  if (!r.ok) {
    toast(r.error || 'No se pudo guardar', 'err')
    return
  }
  toast('Datos guardados', 'ok')
}
</script>

<template>
  <Modal :open="abierto" title="Mis datos profesionales" @update:open="cerrar">
    <NotaAyuda class="u-mb-12">Estos datos aparecen en el pie de tus recetas, certificados y órdenes de examen.</NotaAyuda>
    <div class="field"><label>Nombre completo</label><input v-model="nombre" /></div>
    <div class="row-2">
      <div class="field"><label>Cédula</label><input v-model="documento" placeholder="V-12345678" /></div>
      <div class="field"><label>Registro / MPPS</label><input v-model="licencia" placeholder="MPPS 12345" /></div>
    </div>
    <div class="field"><label>Especialidad</label><input v-model="especialidad" placeholder="Ej: Medicina General, Cardiología" /></div>
    <div class="field">
      <label>Tu ficha de profesional (para que tu agenda y atenciones queden a tu nombre)</label>
      <select v-model="profesionalId" :disabled="fichaBloqueada">
        <option :value="null">— Sin vincular —</option>
        <option v-for="p in professionals" :key="p.id" :value="p.id">{{ p.name }}{{ p.specialty ? ' · ' + p.specialty : '' }}</option>
      </select>
      <div v-if="fichaBloqueada" class="u-fs-12 u-suave u-mt-4">
        Ya está vinculada. Si no es la tuya, pedile a la dirección que la cambie desde Usuarios.
      </div>
      <div v-else-if="!myProfId" class="u-fs-12 u-suave u-mt-4">
        Elegí la tuya con cuidado: una vez guardada, solo la dirección la puede cambiar.
      </div>
    </div>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrar">Cancelar</button>
      <button class="btn btn-primary" :disabled="guardando" @click="onGuardar">Guardar</button>
    </template>
  </Modal>
</template>
