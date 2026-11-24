<script setup lang="ts">
/**
 * Buscador de diagnósticos — nació igual a `cie10Btn()`/`openCie10()`/
 * `pickCie10()` de index.html:5221-5246 (botón chico que abre el modal; al
 * elegir agrega "CÓDIGO - Nombre" como línea nueva del campo enlazado con
 * `v-model`). Desde 2026-10-09 busca en la CIE-10 Chile completa del servidor
 * (`cie10_buscar`, 39.877 códigos DEIS/MINSAL) y tiene una pestaña SNOMED CT.
 * Las líneas así escritas las codifica la base sola en `diagnosticos`
 * (supabase/_respaldo_cie10/2026-10-09). Sin texto, o si el servidor no
 * responde, muestra la lista local de frecuentes (`core/cie10.ts`).
 */
import { computed, nextTick, ref, watch } from 'vue'
import { Icon, Modal } from '@redmedica/ui-kit'
import { agregarCie10, agregarSnomed, buscarCie10, sctValido, type Cie10 } from '../core/cie10'
import { sb } from '../core/supabase'

const modelo = defineModel<string | null | undefined>({ required: true })

interface Resultado extends Cie10 {
  legado?: boolean
}

const abierto = ref(false)
const pestana = ref<'cie10' | 'snomed'>('cie10')
const q = ref('')
const input = ref<HTMLInputElement | null>(null)
const remotos = ref<Resultado[] | null>(null)
const buscando = ref(false)
const sctId = ref('')
const sctTermino = ref('')

const locales = computed<Resultado[]>(() => buscarCie10(q.value))
const lista = computed<Resultado[]>(() => (q.value.trim().length >= 2 && remotos.value ? remotos.value : locales.value))
const sctOk = computed(() => sctValido(sctId.value))

let timer: ReturnType<typeof setTimeout> | undefined
let turno = 0
watch(q, (v) => {
  clearTimeout(timer)
  const t = v.trim()
  if (t.length < 2) {
    remotos.value = null
    return
  }
  timer = setTimeout(() => void buscar(t), 250)
})

async function buscar(t: string): Promise<void> {
  const mio = ++turno
  buscando.value = true
  const { data, error } = await sb.rpc('cie10_buscar', { p_q: t, p_limite: 80 })
  if (mio !== turno) return
  buscando.value = false
  // Sin servidor se queda con la lista local, que ya se está mostrando.
  remotos.value = error ? null : (data ?? []).map((d) => ({ c: d.codigo, n: d.descripcion, legado: d.uso === 'legado' }))
}

async function abrir(): Promise<void> {
  q.value = ''
  remotos.value = null
  sctId.value = ''
  sctTermino.value = ''
  pestana.value = 'cie10'
  abierto.value = true
  await nextTick()
  input.value?.focus()
}

function elegir(d: Cie10): void {
  modelo.value = agregarCie10(modelo.value, d)
  abierto.value = false
}

function agregarSct(): void {
  if (!sctOk.value) return
  modelo.value = agregarSnomed(modelo.value, sctId.value, sctTermino.value)
  abierto.value = false
}
</script>

<template>
  <button type="button" class="btn btn-ghost cie-boton" @click="abrir"><Icon name="buscar" :size="14" /> CIE-10</button>
  <Modal v-model:open="abierto" variant="dialog" size="lg" title="Diagnóstico codificado">
    <div class="seg-tabs u-flex u-gap-6 u-mb-10">
      <button type="button" class="btn" :class="pestana === 'cie10' ? 'btn-primary' : 'btn-ghost'" @click="pestana = 'cie10'">CIE-10</button>
      <button type="button" class="btn" :class="pestana === 'snomed' ? 'btn-primary' : 'btn-ghost'" @click="pestana = 'snomed'">SNOMED CT</button>
    </div>

    <template v-if="pestana === 'cie10'">
      <input ref="input" v-model="q" class="search-input" placeholder="Buscá por diagnóstico o código (ej: diabetes, I10, neumonía)…" autocomplete="off" />
      <div class="list u-mt-10">
        <div v-for="d in lista" :key="d.c" class="list-row row-clickable" @click="elegir(d)">
          <div class="lr-main">
            <div class="lr-title"><span class="cie-codigo">{{ d.c }}</span> · {{ d.n }}</div>
            <div v-if="d.legado" class="lr-sub u-suave">Sin uso clínico vigente en Chile</div>
          </div>
          <span class="lr-open">Agregar ›</span>
        </div>
        <div v-if="buscando && !lista.length" class="list-empty">Buscando…</div>
        <div v-else-if="!lista.length" class="list-empty">Sin resultados. Podés escribir el diagnóstico a mano en el campo.</div>
      </div>
      <p class="cie-nota">CIE-10 versión Chile (DEIS/MINSAL). Las líneas que empiezan con un código quedan registradas como diagnóstico codificado al guardar.</p>
    </template>

    <template v-else>
      <div class="field"><label>Identificador del concepto (SCTID)</label><input v-model="sctId" inputmode="numeric" placeholder="ej: 22298006" autocomplete="off" /></div>
      <div class="field"><label>Término</label><input v-model="sctTermino" placeholder="ej: Infarto de miocardio" @keydown.enter="agregarSct" /></div>
      <p v-if="sctId.trim() && !sctOk" class="cie-error">Ese identificador no es válido (revisá que esté completo: el último dígito es de control).</p>
      <p class="cie-nota">El catálogo SNOMED CT no viene incluido: copiá el identificador desde el navegador de SNOMED que use la clínica.</p>
    </template>

    <template #footer>
      <div class="spacer"></div>
      <button type="button" class="btn" @click="abierto = false">Cerrar</button>
      <button v-if="pestana === 'snomed'" type="button" class="btn btn-primary" :disabled="!sctOk" @click="agregarSct">Agregar</button>
    </template>
  </Modal>
</template>

<style scoped>
/* (0,2,0) le gana a `.btn` (0,1,0) en padding; `.btn-ghost:hover` no toca padding ni font-size. */
.cie-boton{padding:4px 10px;font-size:12px}
.cie-codigo{font-family:monospace;color:var(--primary);font-weight:700}
.cie-nota{font-size:12px;color:var(--ink-soft);margin:8px 0 0}
.cie-error{color:var(--danger);font-size:13px;margin:4px 0 0}
</style>
