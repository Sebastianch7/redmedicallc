<script setup lang="ts">
/** "Interconsultor" — igual a `loadInterconsultas()`/`openInterconsulta()`/`saveInterconsulta()` de index.html:6832-6859. */
import { onMounted, watch } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { ESPECIALIDADES_INTERCONSULTA } from '../constants'
import { useFichaER } from '../composables/useFichaER'
import { useInterconsultor } from '../composables/useInterconsultor'

const { enc, visita } = useFichaER()
const { interconsultas, cargando, form, cargar, solicitar, eliminar } = useInterconsultor()
const { toast } = useNotify()

onMounted(() => enc.value && cargar(enc.value))
watch(
  () => enc.value?.id,
  () => enc.value && cargar(enc.value)
)

async function onSolicitar(): Promise<void> {
  if (!enc.value) return
  const ok = await solicitar(enc.value, visita.value?.professional_id ?? null)
  toast(ok ? 'Interconsulta solicitada' : 'No se pudo solicitar', ok ? 'ok' : 'err')
}

async function onEliminar(id: string): Promise<void> {
  if (!enc.value) return
  await eliminar(enc.value, id)
}
</script>

<template>
  <div class="er-pane">
    <div class="panel">
      <div class="panel-h">Solicitar interconsulta</div>
      <div class="panel-c">
        <div class="field">
          <label>Especialidad</label>
          <select v-model="form.especialidad">
            <option v-for="e in ESPECIALIDADES_INTERCONSULTA" :key="e">{{ e }}</option>
          </select>
        </div>
        <div class="field"><label>Motivo / pregunta clínica</label><textarea v-model="form.motivo" rows="3" placeholder="Ej: paciente con dolor abdominal, se solicita valoración por cirugía…"></textarea></div>
        <div class="p-add"><button class="btn btn-primary" @click="onSolicitar">Solicitar</button></div>
      </div>
    </div>

    <div class="panel u-mt-12">
      <div class="panel-h">Interconsultas solicitadas</div>
      <div class="panel-c">
        <div v-if="cargando" class="doc-empty">Cargando…</div>
        <div v-else-if="!interconsultas.length" class="doc-empty">Sin interconsultas solicitadas.</div>
        <div v-for="i in interconsultas" :key="i.id" class="med-row">
          <div class="mr-main">
            <div class="mr-title">{{ i.name }}</div>
            <div v-if="i.clinical" class="mr-sub">{{ i.clinical }}</div>
          </div>
          <button class="btn btn-danger inc-btn-borrar" @click="onEliminar(i.id)">×</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.inc-btn-borrar{padding:4px 8px}
</style>
