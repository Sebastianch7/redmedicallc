<script setup lang="ts">
/**
 * "Rangos de laboratorio" — funcionalidad nueva (2026-10-09). Lista los
 * valores de referencia que usa la carga de resultados: los orientativos de
 * RedMédica (adultos) y los propios de la clínica, que mandan sobre los
 * globales. Un global no se edita: "Usar el mío" crea uno propio a partir de él.
 */
import { computed, onMounted, reactive, ref } from 'vue'
import { Modal, useNotify } from '@redmedica/ui-kit'
import { cargarRangos, eliminarRango, guardarRango } from '../api'
import type { RangoReferencia } from '../types'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { toast } = useNotify()
const rangos = ref<RangoReferencia[]>([])
const cargando = ref(false)
const filtro = ref('')
const editando = ref(false)
const guardando = ref(false)
const form = reactive<Partial<RangoReferencia>>({})

const SEXO: Record<string, string> = { M: 'Hombres', F: 'Mujeres' }

const visibles = computed(() => {
  const q = filtro.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  return rangos.value.filter((r) => !q || r.analito.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q))
})

function rangoTexto(r: Partial<RangoReferencia>): string {
  if (r.ref_min != null && r.ref_max != null) return `${r.ref_min} – ${r.ref_max}`
  if (r.ref_max != null) return `≤ ${r.ref_max}`
  if (r.ref_min != null) return `≥ ${r.ref_min}`
  return '—'
}

async function cargar(): Promise<void> {
  cargando.value = true
  try {
    rangos.value = await cargarRangos()
  } catch (e) {
    toast('No se pudieron cargar los rangos: ' + (e instanceof Error ? e.message : ''), 'err')
  } finally {
    cargando.value = false
  }
}

function abrir(r?: RangoReferencia, copiar = false): void {
  Object.keys(form).forEach((k) => delete (form as Record<string, unknown>)[k])
  Object.assign(form, r ? { ...r, id: copiar ? undefined : r.id, organization_id: undefined } : { analito: '', unidad: '', sexo: null, edad_min: 0, edad_max: 150, ref_min: null, ref_max: null, nota: '' })
  editando.value = true
}

function numero(v: unknown): number | null {
  const t = String(v ?? '').trim().replace(',', '.')
  return t === '' || isNaN(Number(t)) ? null : Number(t)
}

async function guardar(): Promise<void> {
  const ref_min = numero(form.ref_min)
  const ref_max = numero(form.ref_max)
  if (!String(form.analito || '').trim()) return toast('Falta el analito', 'err')
  if (ref_min == null && ref_max == null) return toast('Poné al menos un límite (mínimo o máximo)', 'err')
  if (ref_min != null && ref_max != null && ref_max < ref_min) return toast('El máximo no puede ser menor que el mínimo', 'err')
  guardando.value = true
  try {
    await guardarRango({ ...form, ref_min, ref_max, edad_min: numero(form.edad_min) ?? 0, edad_max: numero(form.edad_max) ?? 150 })
  } catch (e) {
    toast(e instanceof Error ? e.message : 'No se pudo guardar', 'err')
    return
  } finally {
    guardando.value = false
  }
  toast('Rango guardado', 'ok')
  editando.value = false
  await cargar()
}

async function borrar(r: RangoReferencia): Promise<void> {
  if (!confirm(`¿Borrar el rango propio de ${r.analito}? Vuelve a usarse el orientativo de RedMédica, si hay.`)) return
  try {
    await eliminarRango(r.id)
  } catch (e) {
    toast(e instanceof Error ? e.message : 'No se pudo borrar', 'err')
    return
  }
  toast('Rango borrado', 'ok')
  await cargar()
}

onMounted(cargar)
</script>

<template>
  <NotaAyuda class="u-mb-14">
    Estos rangos se usan al cargar valores de laboratorio para marcar <b>bajo</b>, <b>normal</b> o <b>alto</b>, según sexo y edad del paciente. Los de
    <b>RedMédica</b> son orientativos para adultos; cada laboratorio debe usar los de su método. Un rango <b>propio</b> manda sobre el de RedMédica.
  </NotaAyuda>
  <div class="rangos-barra">
    <input v-model="filtro" class="search-input rangos-buscar" placeholder="Buscar analito…" />
    <div class="spacer u-flex-1"></div>
    <button class="btn btn-primary" @click="abrir()">+ Nuevo rango propio</button>
  </div>

  <div v-if="cargando" class="doc-empty">Cargando…</div>
  <div v-else class="card">
    <div class="card-c u-p-0 u-scroll-x">
      <table class="audit-table rangos-tabla">
        <thead>
          <tr><th>Analito</th><th>Unidad</th><th>Sexo</th><th>Edad</th><th>Referencia</th><th>Origen</th><th></th></tr>
        </thead>
        <tbody>
          <tr v-for="r in visibles" :key="r.id">
            <td><b>{{ r.analito }}</b><div v-if="r.nota" class="u-fs-11 u-suave">{{ r.nota }}</div></td>
            <td>{{ r.unidad || '—' }}</td>
            <td>{{ r.sexo ? SEXO[r.sexo] : 'Todos' }}</td>
            <td>{{ r.edad_min }}{{ r.edad_max >= 150 ? '+' : ' a ' + r.edad_max }} años</td>
            <td class="u-nowrap">{{ rangoTexto(r) }}</td>
            <td><span :style="{ color: r.organization_id ? 'var(--primary)' : 'var(--ink-soft)', fontWeight: 600 }">{{ r.organization_id ? 'Propio' : 'RedMédica' }}</span></td>
            <td class="u-nowrap u-derecha">
              <template v-if="r.organization_id">
                <button class="btn btn-ghost rangos-btn-chico" @click="abrir(r)">Editar</button>
                <button class="btn btn-ghost rangos-btn-borrar" @click="borrar(r)">Borrar</button>
              </template>
              <button v-else class="btn btn-ghost rangos-btn-chico" @click="abrir(r, true)">Usar el mío</button>
            </td>
          </tr>
          <tr v-if="!visibles.length"><td colspan="7" class="u-centro u-suave">Sin rangos que coincidan.</td></tr>
        </tbody>
      </table>
    </div>
  </div>

  <Modal v-model:open="editando" variant="dialog" :title="form.id ? 'Editar rango propio' : 'Nuevo rango propio'">
    <div class="field"><label for="rg-an">Analito</label><input id="rg-an" v-model="form.analito" placeholder="ej: Glucosa" /></div>
    <div class="row-2">
      <div class="field"><label for="rg-un">Unidad</label><input id="rg-un" v-model="form.unidad" placeholder="ej: mg/dL" /></div>
      <div class="field">
        <label for="rg-sx">Sexo</label>
        <select id="rg-sx" v-model="form.sexo">
          <option :value="null">Todos</option>
          <option value="M">Hombres</option>
          <option value="F">Mujeres</option>
        </select>
      </div>
    </div>
    <div class="row-2">
      <div class="field"><label for="rg-e1">Edad desde (años)</label><input id="rg-e1" v-model="form.edad_min" inputmode="numeric" /></div>
      <div class="field"><label for="rg-e2">Edad hasta (años)</label><input id="rg-e2" v-model="form.edad_max" inputmode="numeric" /></div>
    </div>
    <div class="row-2">
      <div class="field"><label for="rg-mn">Mínimo</label><input id="rg-mn" v-model="form.ref_min" inputmode="decimal" placeholder="vacío = sin mínimo" /></div>
      <div class="field"><label for="rg-mx">Máximo</label><input id="rg-mx" v-model="form.ref_max" inputmode="decimal" placeholder="vacío = sin máximo" /></div>
    </div>
    <div class="field"><label for="rg-nt">Nota</label><input id="rg-nt" v-model="form.nota" placeholder="ej: En ayunas" /></div>
    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="editando = false">Cancelar</button>
      <button class="btn btn-primary" :disabled="guardando" @click="guardar">Guardar</button>
    </template>
  </Modal>
</template>

<style scoped>
.rangos-barra{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
.rangos-buscar{max-width:280px}
.rangos-tabla{min-width:720px}
.rangos-btn-chico{padding:3px 10px}
/* .btn: le gana a .btn-ghost:hover, que pisa el color (antes lo hacía el style en línea) */
.btn.rangos-btn-borrar{padding:3px 10px;color:var(--danger)}
</style>
