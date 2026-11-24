<script setup lang="ts">
/**
 * Ver / editar / eliminar un examen o resultado ya cargado — igual a
 * `openResultEntry()`/`saveResult()`/`deleteResult()` de index.html:7948-7993.
 * Además del original (2026-10-09): tabla de **valores** con su rango de
 * referencia (según sexo y edad del paciente; los de la clínica mandan) y el
 * estado bajo/normal/alto. Se guarda todo junto con `resultado_cargar`.
 */
import { onMounted, reactive, ref, watch } from 'vue'
import { Modal, useNotify } from '@redmedica/ui-kit'
import { EXAM_CATS } from '../constants'
import * as api from '../api'
import { estadoValor } from '../helpers'
import type { EstadoValor, ExamResult, ValorExamen } from '../types'

const props = defineProps<{ resultado: ExamResult | null; patientId: string }>()
const emit = defineEmits<{ cerrar: []; cambio: [] }>()
const { toast } = useNotify()

const form = reactive<api.DatosResultado>({ category: 'laboratorio', status: 'solicitado', name: '', performedAt: '', report: '', fileUrl: '' })
const guardando = ref(false)
const valores = ref<ValorExamen[]>([])
const cargandoValores = ref(false)
const analitos = ref<string[]>([])

const ESTADO: Record<EstadoValor, { t: string; c: string; bg: string }> = {
  bajo: { t: 'Bajo', c: '#8a5300', bg: '#fff4d6' },
  alto: { t: 'Alto', c: '#a01c1c', bg: '#fdeaea' },
  normal: { t: 'Normal', c: '#0f6b3a', bg: '#e6f4ea' },
  sin_rango: { t: 'Sin rango', c: '#5f6b7a', bg: '#eef1f5' },
  no_numerico: { t: '—', c: '#5f6b7a', bg: 'transparent' },
}

watch(
  () => props.resultado,
  async (r) => {
    if (!r) return
    Object.assign(form, { category: r.category, status: r.status, name: r.name || '', performedAt: r.performed_at || '', report: r.report || '', fileUrl: r.file_url || '' })
    valores.value = []
    cargandoValores.value = true
    try {
      valores.value = await api.cargarValoresResultado(r.id)
    } catch {
      valores.value = []
    } finally {
      cargandoValores.value = false
    }
  },
  { immediate: true }
)

onMounted(async () => {
  analitos.value = await api.cargarAnalitos().catch(() => [])
})

function agregarFila(): void {
  valores.value.push({ analito: '', valor: '', unidad: '', ref_min: null, ref_max: null })
}

/** Al elegir el analito trae unidad y rango que aplican al paciente, si el profesional no los escribió. */
async function completarRango(v: ValorExamen): Promise<void> {
  if (!v.analito.trim() || v.ref_min != null || v.ref_max != null) return
  const r = await api.rangoSugerido(props.patientId, v.analito)
  if (!r) return
  v.ref_min = r.ref_min
  v.ref_max = r.ref_max
  if (!v.unidad) v.unidad = r.unidad || ''
}

function numeroOVacio(e: Event): number | null {
  const t = (e.target as HTMLInputElement).value.trim().replace(',', '.')
  return t === '' || isNaN(Number(t)) ? null : Number(t)
}

/** Solo links http(s): un `javascript:` pegado en el campo no puede quedar como enlace clickeable. */
function linkSeguro(u: string): string | null {
  return /^https?:\/\//i.test(u.trim()) ? u.trim() : null
}

async function onGuardar(): Promise<void> {
  if (!props.resultado) return
  if (!form.name.trim()) {
    toast('El examen necesita un nombre', 'err')
    return
  }
  guardando.value = true
  try {
    await api.actualizarResultado(props.resultado, props.patientId, form, valores.value)
  } catch (e) {
    toast('Error: ' + (e instanceof Error ? e.message : ''), 'err')
    return
  } finally {
    guardando.value = false
  }
  toast(props.resultado.status !== 'resultado' && form.status === 'resultado' ? 'Guardado. El paciente recibe el aviso.' : 'Guardado', 'ok')
  emit('cambio')
  emit('cerrar')
}

async function onEliminar(): Promise<void> {
  if (!props.resultado || !confirm('¿Eliminar este examen/resultado?')) return
  try {
    await api.eliminarResultado(props.resultado.id)
  } catch {
    toast('No se pudo eliminar', 'err')
    return
  }
  toast('Eliminado', 'ok')
  emit('cambio')
  emit('cerrar')
}
</script>

<template>
  <Modal :open="!!resultado" title="Examen / resultado" size="lg" @update:open="emit('cerrar')">
    <div class="row-2">
      <div class="field">
        <label for="re-cat">Categoría</label>
        <select id="re-cat" v-model="form.category">
          <option v-for="(label, k) in EXAM_CATS" :key="k" :value="k">{{ label }}</option>
        </select>
      </div>
      <div class="field">
        <label for="re-status">Estado</label>
        <select id="re-status" v-model="form.status">
          <option value="solicitado">Solicitado</option>
          <option value="resultado">Resultado cargado</option>
        </select>
      </div>
    </div>
    <div class="row-2">
      <div class="field"><label for="re-name">Examen</label><input id="re-name" v-model="form.name" /></div>
      <div class="field"><label for="re-date">Fecha</label><input id="re-date" v-model="form.performedAt" type="date" /></div>
    </div>

    <div class="field">
      <!-- div y no label: un label le pasa sus clics al botón (tocar "Valores" agregaba una fila) -->
      <div class="re-valores-h">
        <span>Valores</span>
        <button type="button" class="btn btn-ghost re-btn-agregar" @click="agregarFila">+ Agregar valor</button>
      </div>
      <div v-if="cargandoValores" class="u-fs-13 u-suave">Cargando valores…</div>
      <div v-else-if="valores.length" class="u-scroll-x">
        <table class="audit-table re-valores">
          <thead>
            <tr><th>Analito</th><th>Valor</th><th>Unidad</th><th>Mín.</th><th>Máx.</th><th>Estado</th><th></th></tr>
          </thead>
          <tbody>
            <tr v-for="(v, i) in valores" :key="i">
              <td><input v-model="v.analito" list="re-analitos" placeholder="ej: Hemoglobina" @change="completarRango(v)" /></td>
              <td><input v-model="v.valor" class="re-in-valor" /></td>
              <td><input v-model="v.unidad" class="re-in-valor" /></td>
              <td><input :value="v.ref_min ?? ''" class="re-in-rango" inputmode="decimal" @change="v.ref_min = numeroOVacio($event)" /></td>
              <td><input :value="v.ref_max ?? ''" class="re-in-rango" inputmode="decimal" @change="v.ref_max = numeroOVacio($event)" /></td>
              <td>
                <span v-if="v.valor.trim()" class="re-chip" :style="{ color: ESTADO[estadoValor(v.valor, v.ref_min, v.ref_max)].c, background: ESTADO[estadoValor(v.valor, v.ref_min, v.ref_max)].bg }">
                  {{ ESTADO[estadoValor(v.valor, v.ref_min, v.ref_max)].t }}
                </span>
              </td>
              <td><button type="button" class="btn btn-ghost re-btn-quitar" title="Quitar" @click="valores.splice(i, 1)">×</button></td>
            </tr>
          </tbody>
        </table>
        <datalist id="re-analitos"><option v-for="a in analitos" :key="a" :value="a" /></datalist>
        <p class="re-ayuda-rango">
          El rango se completa solo según sexo y edad del paciente (adulto si no tiene fecha de nacimiento); corregilo con el del laboratorio si es distinto.
        </p>
      </div>
      <div v-else class="u-fs-13 u-suave">Sin valores cargados. Para laboratorio, agregá cada analito con su valor.</div>
    </div>

    <div class="field"><label for="re-report">Informe / resultado</label><textarea id="re-report" v-model="form.report" rows="4"></textarea></div>
    <div class="field"><label for="re-link">Link a imagen/PDF</label><input id="re-link" v-model="form.fileUrl" /></div>
    <a v-if="linkSeguro(form.fileUrl)" :href="linkSeguro(form.fileUrl)!" target="_blank" rel="noopener" class="btn btn-ghost re-abrir-link">Abrir link ↗</a>
    <template #footer>
      <button class="btn btn-danger" @click="onEliminar">Eliminar</button>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="emit('cerrar')">Volver</button>
      <button class="btn btn-primary" :disabled="guardando" @click="onGuardar">Guardar</button>
    </template>
  </Modal>
</template>

<style scoped>
.re-valores-h {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12.5px;
  font-weight: 600;
  margin-bottom: 6px;
}
.re-valores input {
  padding: 4px 6px;
  font-size: 13px;
}
.re-chip {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}
/* Anchos de las celdas de valores: le ganan a .field input{width:100%} (0,1,1). */
.re-in-valor{width:80px}
.re-in-rango{width:64px}
.re-btn-agregar{padding:3px 10px;font-size:12px}
.re-btn-quitar{padding:2px 8px}
.re-ayuda-rango{font-size:12px;color:var(--ink-soft);margin:6px 0 0}
.re-abrir-link{margin-top:2px}
</style>
