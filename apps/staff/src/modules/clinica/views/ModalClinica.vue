<script setup lang="ts">
/**
 * Igual a `openClinicSettings()`/`saveClinic()` de index.html:5068-5113. Se
 * repuebla desde `org` cada vez que se abre (`watch(abierta, ...)`, no en
 * el montaje) porque este modal, como `ModalUsuarios`, vive montado toda la
 * sesión — mismo motivo que el `watch(profActualId, ...)` de
 * `ModalProfesionalEdit`.
 */
import { ref, watch } from 'vue'
import { Modal, useNotify } from '@redmedica/ui-kit'
import { useEstadoStaff } from '../../../core/estado'
import { useClinica } from '../composables/useClinica'
import { sb } from '../../../core/supabase'
import { PAIS_POR_DEFECTO, type PaisInfo } from '../../../core/pais'
import BloqueMarca from '../components/BloqueMarca.vue'
import BloqueTercerosApi from '../components/BloqueTercerosApi.vue'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { org } = useEstadoStaff()
const { abierta, guardando, cerrar, guardar } = useClinica()
const { toast } = useNotify()

const name = ref('')
const address = ref('')
const phone = ref('')
const rif = ref('')
const nuevaClave = ref('')
const pais = ref(PAIS_POR_DEFECTO.code)
/** Países de la tabla `countries`. Si no se pueden leer, el campo no se muestra y el país no se toca. */
const paises = ref<PaisInfo[]>([])
async function cargarPaises(): Promise<void> {
  if (paises.value.length) return
  const { data } = await sb.from('countries').select('code,name,phone_prefix,doc_label,doc_hint').order('name')
  paises.value = (data as PaisInfo[] | null) || []
}

watch(abierta, (v) => {
  if (!v) return
  void cargarPaises()
  const o = org.value || {}
  name.value = o.name || ''
  address.value = o.address || ''
  phone.value = o.phone || ''
  rif.value = o.rif || ''
  pais.value = o.country_code || PAIS_POR_DEFECTO.code
  nuevaClave.value = ''
})

async function onGuardar(): Promise<void> {
  const r = await guardar({ name: name.value, address: address.value, phone: phone.value, rif: rif.value, pais: paises.value.find((x) => x.code === pais.value) || null, nuevaClave: nuevaClave.value })
  if (!r.ok) {
    toast(r.error || 'No se pudo guardar', 'err')
    return
  }
  toast(nuevaClave.value.trim() === 'quitar' ? 'Clave quitada' : nuevaClave.value.trim() ? 'Clave actualizada' : 'Datos de la clínica guardados', 'ok')
}
</script>

<template>
  <Modal :open="abierta" title="Datos de la clínica" @update:open="cerrar">
    <div class="field"><label>Nombre de la clínica</label><input v-model="name" /></div>
    <div class="field"><label>Dirección</label><input v-model="address" placeholder="Av. / calle, ciudad" /></div>
    <div class="row-2">
      <div class="field"><label>Teléfono</label><input v-model="phone" /></div>
      <div class="field"><label>RIF</label><input v-model="rif" /></div>
    </div>
    <div v-if="paises.length" class="field">
      <label>País</label>
      <select v-model="pais">
        <option v-for="p in paises" :key="p.code" :value="p.code">{{ p.name }} ({{ p.phone_prefix }})</option>
      </select>
    </div>
    <NotaAyuda>
      Estos datos salen en el encabezado de las recetas y órdenes impresas. El país define el indicativo que se usa para escribirle por
      WhatsApp al paciente y el tipo de documento de identidad.
    </NotaAyuda>

    <BloqueMarca :abierta="abierta" />
    <BloqueTercerosApi :abierta="abierta" />

    <div class="section-label u-mt-14">Panel administrativo (jefatura)</div>
    <div class="field">
      <label>Clave para entrar a Administración</label>
      <input v-model="nuevaClave" type="password" placeholder="Escribí una nueva para cambiarla · vacío = no cambiar" />
    </div>
    <div class="note note-info">
      Si ponés una clave, hay que escribirla para ver el módulo Administración. Por seguridad ya no se muestra la actual: dejala vacía
      si no querés cambiarla, o escribí <b>quitar</b> para sacarla.<br />
      <b>Importante:</b> esta clave es una cortina para que no la vea cualquiera de reojo, no un candado. Lo que protege de verdad la
      caja, la auditoría y las recetas son los permisos por rol.
    </div>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrar">Cancelar</button>
      <button class="btn btn-primary" :disabled="guardando" @click="onGuardar">Guardar</button>
    </template>
  </Modal>
</template>
