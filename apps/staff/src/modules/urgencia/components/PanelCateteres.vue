<script setup lang="ts">
/**
 * Catéteres / dispositivos — igual a `loadCatheters()`/`openCatheterModal()`/
 * `saveCatheter()`/`removeCatheter()` de index.html:7715-7773.
 */
import { onMounted, ref, watch } from 'vue'
import { Modal, useNotify } from '@redmedica/ui-kit'
import { fmtDate } from '@redmedica/date-utils'
import type { Encuentro } from '@redmedica/domain-encuentro'
import { useCateteres } from '../composables/useCateteres'
import { TIPOS_CATETER } from '../constants'
import { diasInstalado } from '../helpers'

const props = defineProps<{ enc: Encuentro }>()
const { cateteres, cargando, form, cargar, agregar, retirar } = useCateteres()
const { toast } = useNotify()

onMounted(() => cargar(props.enc))
watch(
  () => props.enc.id,
  () => cargar(props.enc)
)

const modalAbierto = ref(false)

function abrir(): void {
  form.tipo = TIPOS_CATETER[0]
  modalAbierto.value = true
}
function cerrar(): void {
  modalAbierto.value = false
}

async function onGuardar(): Promise<void> {
  const r = await agregar(props.enc, TIPOS_CATETER[0])
  if (!r.ok) {
    toast(r.error || 'No se pudo registrar', 'err')
    return
  }
  toast('Catéter registrado', 'ok')
  cerrar()
}

/** Igual a `removeCatheter()` de index.html:7772: pide confirmación antes de retirar. */
async function onRetirar(id: string): Promise<void> {
  if (!confirm('¿Retirar este catéter?')) return
  const ok = await retirar(props.enc, id)
  toast(ok ? 'Catéter retirado' : 'No se pudo retirar', ok ? 'ok' : 'err')
}

defineExpose({ abrir })
</script>

<template>
  <div>
    <div v-if="cargando" class="doc-empty">Cargando…</div>
    <div v-else-if="!cateteres.length" class="doc-empty">Sin catéteres instalados.</div>
    <table v-else class="hm-table">
      <thead>
        <tr>
          <th>Catéter</th>
          <th>Ubicación</th>
          <th>Instalado</th>
          <th>Días</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="c in cateteres" :key="c.id">
          <td><b>{{ c.catheter_type }}</b></td>
          <td>{{ c.location || '—' }}</td>
          <td>{{ c.installed_at ? fmtDate(c.installed_at) : '—' }}</td>
          <td>{{ diasInstalado(c.installed_at, new Date()) ?? '—' }}</td>
          <td><a class="mk-del" title="Retirar" @click="onRetirar(c.id)">✕</a></td>
        </tr>
      </tbody>
    </table>

    <Modal :open="modalAbierto" title="Instalar catéter / dispositivo" @update:open="cerrar">
      <div class="field">
        <label>Tipo</label>
        <select v-model="form.tipo">
          <option v-for="t in TIPOS_CATETER" :key="t" :value="t">{{ t }}</option>
        </select>
      </div>
      <div class="field"><label>Ubicación</label><input v-model="form.ubicacion" placeholder="Ej: brazo derecho, yugular…" /></div>
      <div class="row-2">
        <div class="field"><label>Fecha instalación</label><input v-model="form.fecha" type="date" /></div>
        <div class="field"><label>Hora</label><input v-model="form.hora" type="time" /></div>
      </div>
      <div class="field"><label>Notas</label><input v-model="form.notas" /></div>
      <template #footer>
        <div class="spacer"></div>
        <button class="btn btn-ghost" @click="cerrar">Cancelar</button>
        <button class="btn btn-primary" @click="onGuardar">Guardar</button>
      </template>
    </Modal>
  </div>
</template>
