<script setup lang="ts">
/**
 * "Resultados" — igual a `resultadosBodyHTML()`/`loadResults()`/`addResult()`
 * de index.html:7914-7989. Clic en uno abre `ModalResultado.vue` (ver,
 * editar, eliminar — `openResultEntry()`, T5.14).
 */
import { onMounted, ref, watch } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { fmtDate } from '@redmedica/date-utils'
import { useFichaER } from '../composables/useFichaER'
import { useResultadosEr } from '../composables/useResultadosEr'
import { EXAM_CATS } from '../constants'
import type { CategoriaExamen, ExamResult } from '../types'
import ModalResultado from './ModalResultado.vue'

const { visita } = useFichaER()
const { resultados, filtro, cargando, form, cargar, elegirFiltro, agregar } = useResultadosEr()
const { toast } = useNotify()

const categorias: Array<CategoriaExamen | 'todos'> = ['todos', ...(Object.keys(EXAM_CATS) as CategoriaExamen[])]

onMounted(() => visita.value && cargar(visita.value.patient_id))
watch(
  () => visita.value?.id,
  () => visita.value && cargar(visita.value.patient_id)
)

function etiqueta(c: CategoriaExamen | 'todos'): string {
  return c === 'todos' ? 'Todos' : EXAM_CATS[c]
}

async function onFiltro(c: CategoriaExamen | 'todos'): Promise<void> {
  if (!visita.value) return
  await elegirFiltro(visita.value.patient_id, c)
}

async function onAgregar(): Promise<void> {
  if (!visita.value) return
  const r = await agregar(visita.value.patient_id, visita.value.id)
  toast(r.ok ? 'Examen agregado' : r.error || 'No se pudo agregar', r.ok ? 'ok' : 'err')
}

const abierto = ref<ExamResult | null>(null)

function onCambio(): void {
  if (visita.value) void cargar(visita.value.patient_id)
}
</script>

<template>
  <div class="er-pane">
    <div class="cat-chips">
      <button v-for="c in categorias" :key="c" class="cat-chip" :class="{ active: filtro === c }" @click="onFiltro(c)">{{ etiqueta(c) }}</button>
    </div>
    <div v-if="cargando" class="doc-empty">Cargando…</div>
    <div v-else-if="!resultados.length" class="doc-empty">Sin exámenes en esta categoría.</div>
    <div v-for="r in resultados" v-else :key="r.id" class="doc-item" tabindex="0" @click="abierto = r" @keydown.enter="abierto = r">
      <div class="di-main">
        <div class="di-title">
          {{ r.name }}
          <span class="badge-st res-badge" :class="r.status === 'resultado' ? 'badge-administrado' : 'badge-pendiente'">{{ r.status === 'resultado' ? 'Resultado' : 'Solicitado' }}</span>
        </div>
        <div class="di-sub">{{ EXAM_CATS[r.category] }}{{ r.performed_at ? ' · ' + fmtDate(r.performed_at) : '' }}{{ r.report ? ' · ' + r.report.slice(0, 60) : '' }}</div>
      </div>
      <span class="lr-open">Ver ›</span>
    </div>

    <div class="section-label res-agregar">Agregar examen / resultado</div>
    <div class="res-add">
      <div class="row-2">
        <div class="field">
          <label>Categoría</label>
          <select v-model="form.category">
            <option v-for="(label, k) in EXAM_CATS" :key="k" :value="k">{{ label }}</option>
          </select>
        </div>
        <div class="field">
          <label>Estado</label>
          <select v-model="form.status">
            <option value="solicitado">Solicitado</option>
            <option value="resultado">Resultado cargado</option>
          </select>
        </div>
      </div>
      <div class="row-2">
        <div class="field"><label>Examen</label><input v-model="form.name" placeholder="Ej: RX tórax, Hemograma" /></div>
        <div class="field"><label>Fecha</label><input v-model="form.performedAt" type="date" /></div>
      </div>
      <div class="field"><label>Informe / resultado</label><textarea v-model="form.report" rows="3" placeholder="Texto del informe o resultado…"></textarea></div>
      <div class="field"><label>Link a imagen/PDF (opcional)</label><input v-model="form.fileUrl" placeholder="https://…" /></div>
      <div class="p-add"><button class="btn btn-primary" @click="onAgregar">Agregar</button></div>
    </div>
    <ModalResultado v-if="visita" :resultado="abierto" :patient-id="visita.patient_id" @cerrar="abierto = null" @cambio="onCambio" />
  </div>
</template>

<style scoped>
.res-badge{margin-left:6px}
.res-agregar{margin-top:16px}
</style>
