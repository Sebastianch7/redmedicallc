<script setup lang="ts">
/**
 * "Documentos" (T4.pac.2) + "Exportar historia (FHIR)" (T4.pac.3) — igual a
 * `renderDocumentos()`/`loadPatientDocs()`/`uploadPatientDoc()`/
 * `openPatientDoc()`/`deletePatientDoc()`/`exportPatientFHIR()` de
 * index.html:4610-4675 y :2041-2067.
 */
import { onMounted, ref, watch } from 'vue'
import { Icon } from '@redmedica/ui-kit'
import { fmtDate } from '@redmedica/date-utils'
import { useFichaPaciente } from '../composables/useFichaPaciente'
import { useDocumentosPaciente } from '../composables/useDocumentosPaciente'
import type { DocumentoPaciente } from '../types'

const { pacienteId } = useFichaPaciente()
const { documentos, cargando, subiendo, cargar, subir, abrir, eliminar, exportarFHIR } = useDocumentosPaciente()
const inputArchivo = ref<HTMLInputElement | null>(null)

function iconoDe(nombre: string): string {
  const ext = (nombre.split('.').pop() || '').toLowerCase()
  if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) return 'imagen'
  if (ext === 'pdf') return 'documento'
  if (['doc', 'docx'].includes(ext)) return 'editar'
  if (['xls', 'xlsx', 'csv'].includes(ext)) return 'grafico'
  return 'archivo'
}

function onElegirArchivo(): void {
  inputArchivo.value?.click()
}

async function onArchivoElegido(e: Event): Promise<void> {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file || !pacienteId.value) return
  await subir(pacienteId.value, file)
  ;(e.target as HTMLInputElement).value = ''
}

function onEliminar(d: DocumentoPaciente): void {
  if (pacienteId.value) void eliminar(pacienteId.value, d.path)
}

function onExportar(): void {
  if (pacienteId.value) void exportarFHIR(pacienteId.value)
}

onMounted(() => pacienteId.value && cargar(pacienteId.value))
watch(pacienteId, (id) => id && cargar(id))
</script>

<template>
  <div class="doc-up">
    <div class="section-label doc-titulo-primero">Subir documento</div>
    <p class="doc-texto">Exámenes, informes, imágenes o PDFs del paciente. Se guardan de forma <b>privada y segura</b> (solo tu clínica los ve).</p>
    <input ref="inputArchivo" type="file" class="doc-input-oculto" accept=".pdf,.jpg,.jpeg,.png,.webp,.gif,.doc,.docx,.xls,.xlsx,.csv" @change="onArchivoElegido" />
    <button class="btn btn-primary" :disabled="subiendo" @click="onElegirArchivo"><Icon name="archivo" :size="16" /> {{ subiendo ? 'Subiendo…' : 'Elegir archivo y subir' }}</button>
    <span class="doc-limite">Máx. 25 MB</span>
  </div>

  <div class="section-label doc-titulo-guardados">Documentos guardados</div>
  <div v-if="cargando" class="doc-empty">Cargando…</div>
  <div v-else-if="!documentos.length" class="doc-empty">Todavía no hay documentos. Subí el primero arriba.</div>
  <div v-for="d in documentos" :key="d.path" class="doc-file">
    <div class="df-ic"><Icon :name="iconoDe(d.name)" :size="22" /></div>
    <div class="df-main">
      <div class="df-name">{{ d.name }}</div>
      <div class="df-sub">{{ d.created_at ? fmtDate(d.created_at) : '' }}{{ d.sizeKb != null ? ' · ' + d.sizeKb + ' KB' : '' }}</div>
    </div>
    <button class="btn btn-ghost doc-btn-ver" @click="abrir(d.path)">Ver</button>
    <button class="btn btn-danger doc-btn-borrar" @click="onEliminar(d)">×</button>
  </div>

  <div class="section-label doc-titulo-fhir">Interoperabilidad</div>
  <p class="doc-texto-fhir">Exportá la historia de este paciente en el estándar internacional <b>HL7 FHIR</b> (base para intercambiar datos con otros sistemas médicos).</p>
  <button class="btn btn-ghost" @click="onExportar"><Icon name="cambio" :size="16" /> Exportar historia (FHIR)</button>
</template>

<style scoped>
.doc-titulo-primero{margin-top:0}
.doc-titulo-guardados{margin-top:20px}
.doc-titulo-fhir{margin-top:22px}
.doc-texto{font-size:13px;color:var(--ink-soft);margin:0 0 12px}
.doc-texto-fhir{font-size:13px;color:var(--ink-soft);margin:0 0 10px}
.doc-input-oculto{display:none}
.doc-limite{font-size:12px;color:var(--ink-faint);margin-left:10px}
.doc-btn-ver{padding:5px 12px}
.doc-btn-borrar{padding:5px 9px}
</style>
