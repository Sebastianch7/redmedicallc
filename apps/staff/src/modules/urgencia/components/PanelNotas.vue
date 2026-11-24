<script setup lang="ts">
/**
 * Lista + alta de una nota clínica — igual a `loadNotes()`/`addNote()` de
 * index.html:6868-6897. El original agrega estas notas desde una ventana
 * modal con una tabla redundante (`openNoteModal()`, con plantillas solo
 * para "indicaciones al alta") — acá se simplificó a un textarea inline
 * bajo la lista, mismo mecanismo de guardado (`clinical_notes`, mismo
 * `audit()`), sin la tabla que repetía lo que ya se ve en el panel de atrás.
 * Para "indicaciones al alta" suma la barra "Mis plantillas" (`note_templates`,
 * `loadNoteTemplates()`/`applyNoteTemplate()`/`saveNoteTemplate()`, T5.18).
 */
import { onMounted, ref, watch } from 'vue'
import { Icon, useNotify } from '@redmedica/ui-kit'
import { fmtDateTime } from '@redmedica/date-utils'
import type { Encuentro } from '@redmedica/domain-encuentro'
import { useNotas } from '../composables/useNotas'
import * as api from '../api'
import type { TipoNota } from '../types'

const props = withDefaults(defineProps<{ enc: Encuentro; kind: TipoNota; profId: string | null; readOnly?: boolean; placeholder?: string; buttonLabel?: string; rows?: number }>(), {
  placeholder: 'Escribí y agregá…',
  buttonLabel: '+ Agregar',
  rows: 2,
})
const { notas, cargando, texto, cargar, agregar, eliminar } = useNotas(props.kind)
const { toast } = useNotify()

// Plantillas: igual al original, solo para las indicaciones al alta.
const conPlantillas = props.kind === 'indicaciones_alta' && !props.readOnly
const plantillas = ref<api.PlantillaNota[]>([])
async function cargarPlantillas(): Promise<void> {
  if (conPlantillas) plantillas.value = await api.cargarPlantillasNota(props.kind)
}

function aplicarPlantilla(t: api.PlantillaNota): void {
  texto.value = texto.value.trim() ? texto.value.trim() + '\n' + t.content : t.content
  toast(`✓ Plantilla "${t.name}" agregada`, 'ok')
}

async function guardarComoPlantilla(): Promise<void> {
  const content = texto.value.trim()
  if (!content) return void toast('Escribí el texto antes de guardarlo como plantilla', 'err')
  const name = prompt('Nombre de la plantilla (ej: "Alta reposo", "Control 48h"):')
  if (!name || !name.trim()) return
  try {
    await api.guardarPlantillaNota(props.kind, name.trim(), content)
  } catch (e) {
    return void toast('Error: ' + (e instanceof Error ? e.message : ''), 'err')
  }
  toast('✓ Plantilla guardada', 'ok')
  await cargarPlantillas()
}

async function eliminarPlantilla(t: api.PlantillaNota): Promise<void> {
  if (!confirm('¿Eliminar esta plantilla?')) return
  try {
    await api.eliminarPlantillaNota(t.id)
  } catch {
    return void toast('No se pudo eliminar', 'err')
  }
  await cargarPlantillas()
}

onMounted(() => {
  void cargar(props.enc)
  void cargarPlantillas()
})
watch(
  () => props.enc.id,
  () => cargar(props.enc)
)

async function onAgregar(): Promise<void> {
  if (!texto.value.trim()) {
    toast('Escribí algo', 'err')
    return
  }
  const ok = await agregar(props.enc, props.profId)
  if (!ok) toast('No se pudo guardar', 'err')
}

async function onEliminar(id: string): Promise<void> {
  await eliminar(props.enc, id)
}
</script>

<template>
  <div v-if="cargando" class="doc-empty">Cargando…</div>
  <template v-else>
    <div v-if="!notas.length" class="doc-empty">Sin registros.</div>
    <div v-for="n in notas" :key="n.id" class="note-entry">
      <div class="ne-meta">
        {{ fmtDateTime(n.created_at) }}{{ n.professionals ? ' · ' + n.professionals.name : '' }}
        <a class="pno-borrar" @click="onEliminar(n.id)">✕</a>
      </div>
      <div class="ne-text">{{ n.content }}</div>
    </div>
    <div v-if="conPlantillas" class="pkg-bar u-mt-8">
      <span class="pkg-bar-label"><Icon name="caja" :size="14" /> Mis plantillas:</span>
      <button v-for="t in plantillas" :key="t.id" type="button" class="pkg-chip" :title="t.content.slice(0, 120)" @click="aplicarPlantilla(t)">
        {{ t.name }}<span class="pkg-chip-x" role="button" :aria-label="'Eliminar ' + t.name" @click.stop="eliminarPlantilla(t)">×</span>
      </button>
      <span v-if="!plantillas.length" class="pkg-bar-empty">todavía no tenés — escribí una y guardala</span>
      <button type="button" class="pkg-chip pkg-chip-add" @click="guardarComoPlantilla"><Icon name="guardar" :size="14" /> Guardar como plantilla</button>
    </div>
    <div v-if="!readOnly" class="pno-form">
      <textarea v-model="texto" :rows="rows" class="u-flex-1" :placeholder="placeholder"></textarea>
      <button class="btn btn-sec pno-btn" @click="onAgregar">{{ buttonLabel }}</button>
    </div>
  </template>
</template>

<style scoped>
.pno-borrar{color:var(--danger);cursor:pointer;float:right}
.pno-form{display:flex;gap:8px;margin-top:8px;align-items:flex-start}
.pno-btn{flex:none}
</style>
