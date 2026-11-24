<script setup lang="ts">
/**
 * "Indicar medicamentos, laboratorio e imágenes" — igual a `openIndicaciones()`
 * de index.html:7236-7278: carrito arriba (lo ya indicado, o la canasta de
 * exámenes por pedir), pestañas por tipo, buscador, y "Mis paquetes".
 */
import { computed, ref, watch } from 'vue'
import { Icon, Modal, useNotify } from '@redmedica/ui-kit'
import { EXAM_CATALOG, EXAM_TABS, MED_GROUPS } from '../catalogos'
import { useIndicaciones } from '../composables/useIndicaciones'
import type { Paquete } from '../api'
import ModalPaquete from './ModalPaquete.vue'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { abierto, modo, tab, busqueda, carrito, canasta, paquetes, ocupado, enCanasta, cerrar, agregarMed, agregarExamen, guardarCanasta, quitar, cargarPaquetes, aplicarPaquete, eliminarPaquete } = useIndicaciones()
const { toast } = useNotify()

const titulo = computed(() => (modo.value === 'exams' ? 'Solicitud de exámenes' : modo.value === 'meds' ? 'Indicar medicamentos e infusiones' : 'Indicaciones médicas'))
const ayuda = computed(() =>
  enCanasta.value ? 'Tocá los exámenes: se van juntando arriba. Cuando termines, tocá "Guardar solicitud" y quedan todos en un mismo pedido.' : 'Tocá para indicar. Aparece arriba en "Indicado en esta atención" y ahí lo podés quitar.'
)
const tabs = computed(() => [...(modo.value !== 'exams' ? [{ id: 'med', label: 'Medicamentos' }] : []), ...(modo.value !== 'meds' ? EXAM_TABS.map((t) => ({ id: t.id, label: t.label })) : []), { id: 'pkg', label: 'Mis paquetes' }])

const q = computed(() => busqueda.value.trim().toLowerCase())
const gruposFiltrados = computed(() => MED_GROUPS.map((g) => ({ ...g, meds: g.meds.filter((m) => !q.value || (m.n + ' ' + m.d).toLowerCase().includes(q.value)) })).filter((g) => g.meds.length))
const tabExamen = computed(() => EXAM_TABS.find((t) => t.id === tab.value))
const examenesFiltrados = computed(() => (tabExamen.value ? (EXAM_CATALOG[tabExamen.value.cat] || []).filter((n) => !q.value || n.toLowerCase().includes(q.value)) : []))
const totalCarrito = computed(() => carrito.value.meds.length + carrito.value.examenes.length)

const paqueteEditando = ref<Paquete | null | 'nuevo'>(null)

watch(tab, (t) => {
  busqueda.value = ''
  if (t === 'pkg') void cargarPaquetes().catch(() => toast('No se pudieron cargar los paquetes', 'err'))
})

async function onMed(n: string, d: string, r: string): Promise<void> {
  const res = await agregarMed(n, d, r)
  if (res.ok) toast(`✓ ${n} ${d} ${r}`, 'ok')
  if (res.aviso) toast(res.aviso, 'err')
}

async function onExamen(n: string, cat: string): Promise<void> {
  const res = await agregarExamen(n, cat)
  if (res.ok && !enCanasta.value) toast('✓ Solicitado: ' + n, 'ok')
  if (res.aviso) toast(res.aviso, 'err')
}

async function onGuardarCanasta(): Promise<void> {
  const r = await guardarCanasta()
  toast(r.mensaje, r.ok ? 'ok' : 'err')
  for (const a of r.avisos || []) toast(a, 'err')
}

async function onAplicar(p: Paquete): Promise<void> {
  toast(await aplicarPaquete(p), 'ok')
}

async function onEliminarPaquete(p: Paquete): Promise<void> {
  if (!confirm('¿Eliminar este paquete?')) return
  try {
    await eliminarPaquete(p.id)
  } catch {
    toast('No se pudo eliminar el paquete', 'err')
  }
}

function resumenPaquete(p: Paquete): string {
  const ne = p.items.filter((x) => x.category !== 'medicamento').length
  const nm = p.items.filter((x) => x.category === 'medicamento').length
  return [ne ? ne + ' ex.' : '', nm ? nm + ' med.' : ''].filter(Boolean).join(' + ') || 'vacío'
}
</script>

<template>
  <Modal :open="abierto" :title="titulo" size="xl" @update:open="cerrar">
    <div class="ind-cart">
      <template v-if="enCanasta">
        <div v-if="!canasta.length" class="ind-cart-empty">Tocá los exámenes que querés pedir. Se van juntando acá. Al final tocá "Guardar solicitud".</div>
        <template v-else>
          <div class="ind-cart-h">Órdenes a solicitar ({{ canasta.length }})</div>
          <div class="ind-cart-group">
            <span v-for="(it, i) in canasta" :key="it.name" class="ind-cart-chip"
              >{{ it.name }}<button title="Quitar" :aria-label="'Quitar ' + it.name" @click="canasta.splice(i, 1)"><Icon name="cerrar" :size="12" /></button
            ></span>
          </div>
        </template>
      </template>
      <template v-else>
        <div v-if="!totalCarrito" class="ind-cart-empty">Todavía no agregaste nada. Tocá un ítem abajo y aparece acá para quitarlo si querés.</div>
        <template v-else>
          <div class="ind-cart-h">✓ Indicado en esta atención ({{ totalCarrito }})</div>
          <div v-if="carrito.meds.length" class="ind-cart-group">
            <span class="ind-cart-lbl"><Icon name="receta" :size="16" /></span>
            <span v-for="(m, i) in carrito.meds" :key="'m' + i" class="ind-cart-chip"
              >{{ m.label }}<button title="Quitar" :aria-label="'Quitar ' + m.label" @click="quitar(m)"><Icon name="cerrar" :size="12" /></button
            ></span>
          </div>
          <div v-if="carrito.examenes.length" class="ind-cart-group">
            <span class="ind-cart-lbl"><Icon name="sangre" :size="16" /></span>
            <span v-for="(e, i) in carrito.examenes" :key="'e' + i" class="ind-cart-chip"
              >{{ e.label }}<button title="Quitar" :aria-label="'Quitar ' + e.label" @click="quitar(e)"><Icon name="cerrar" :size="12" /></button
            ></span>
          </div>
        </template>
      </template>
    </div>

    <div class="ind-tabs u-wrap" role="tablist">
      <button v-for="t in tabs" :key="t.id" class="ind-tab" role="tab" :aria-selected="tab === t.id" :class="{ active: tab === t.id }" @click="tab = t.id">{{ t.label }}</button>
    </div>

    <template v-if="tab !== 'pkg'">
      <input v-model="busqueda" class="search-input u-mt-12" placeholder="Buscar…" aria-label="Buscar en el catálogo" />
      <NotaAyuda class="u-mb-10">{{ ayuda }}</NotaAyuda>
      <template v-if="tab === 'med'">
        <div v-for="g in gruposFiltrados" :key="g.r" class="ind-group">
          <div class="ind-group-h">{{ g.label }}</div>
          <div class="ind-chips">
            <button v-for="m in g.meds" :key="m.n + m.d" type="button" class="ind-chip" :disabled="ocupado" @click="onMed(m.n, m.d, g.r)">
              {{ m.n }} <b>{{ m.d }}</b>
            </button>
          </div>
        </div>
        <div v-if="!gruposFiltrados.length" class="doc-empty">Sin resultados.</div>
      </template>
      <div v-else class="ind-chips">
        <button
          v-for="n in examenesFiltrados"
          :key="n"
          type="button"
          class="ind-chip"
          :class="{ 'chip-on': enCanasta && canasta.some((x) => x.name === n) }"
          :disabled="ocupado"
          @click="onExamen(n, tabExamen!.catKey)"
        >
          {{ enCanasta && canasta.some((x) => x.name === n) ? '✓' : '+' }} {{ n }}
        </button>
        <div v-if="!examenesFiltrados.length" class="doc-empty">Sin resultados.</div>
      </div>
    </template>

    <template v-else>
      <NotaAyuda class="mind-nota">
        Creá paquetes de <b>exámenes y medicamentos</b> que usás seguido (ej: "Infarto", "Gastroenteritis"). Después tocás el paquete y se cargan <b>todos de golpe</b> — podés quitar los que no
        necesites. Son <b>tuyos</b>, solo vos los ves.
      </NotaAyuda>
      <button class="btn btn-primary u-mb-14" @click="paqueteEditando = 'nuevo'"><Icon name="mas" :size="16" /> Crear nuevo paquete</button>
      <div v-for="p in paquetes" :key="p.id" class="pkg-card">
        <div class="pkg-info">
          <div class="pkg-name">
            <Icon name="caja" :size="16" /> {{ p.name }} <span class="u-fw4 u-suave u-fs-12">({{ resumenPaquete(p) }})</span>
          </div>
          <div class="pkg-items">{{ p.items.map((it) => it.name).join(' · ') || '—' }}</div>
        </div>
        <div class="pkg-actions">
          <button class="btn btn-primary mind-aplicar" :disabled="ocupado" @click="onAplicar(p)">+ Agregar todo</button>
          <button class="btn btn-ghost mind-icono" title="Editar" aria-label="Editar paquete" @click="paqueteEditando = p"><Icon name="editar" :size="16" /></button>
          <button class="btn btn-danger mind-icono" title="Eliminar" aria-label="Eliminar paquete" @click="onEliminarPaquete(p)">×</button>
        </div>
      </div>
      <div v-if="!paquetes.length" class="doc-empty">Todavía no tenés paquetes. Tocá "Crear nuevo paquete".</div>
    </template>

    <template #footer>
      <div class="spacer"></div>
      <template v-if="enCanasta">
        <button class="btn btn-ghost" @click="cerrar">Cancelar</button>
        <button class="btn btn-primary" :disabled="ocupado" @click="onGuardarCanasta"><Icon name="guardar" :size="16" /> Guardar solicitud</button>
      </template>
      <button v-else class="btn btn-primary" @click="cerrar">Listo</button>
    </template>
  </Modal>

  <ModalPaquete :paquete="paqueteEditando" @cerrar="paqueteEditando = null" />
</template>

<style scoped>
/* Llega a la raíz de NotaAyuda (una sola raíz). (0,2,0) le gana a `.note` (0,1,0) en margin-bottom. */
.mind-nota{margin:12px 0 10px}
/* (0,2,0) le gana a `.btn` (0,1,0) en padding. */
.mind-aplicar{padding:5px 12px}
.mind-icono{padding:5px 9px}
</style>
