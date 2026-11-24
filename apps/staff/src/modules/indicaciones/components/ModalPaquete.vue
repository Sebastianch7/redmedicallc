<script setup lang="ts">
/** Armador de paquetes — igual a `openPackageBuilder()`/`pkgToggle()`/`pkgToggleMed()`/`savePackage()` de index.html:7325-7401. */
import { computed, ref, watch } from 'vue'
import { Icon, Modal, useNotify } from '@redmedica/ui-kit'
import { CAT2KEY, EXAM_CATALOG, MED_GROUPS } from '../catalogos'
import { useIndicaciones } from '../composables/useIndicaciones'
import type { ItemPaquete, Paquete } from '../api'

const props = defineProps<{ paquete: Paquete | null | 'nuevo' }>()
const emit = defineEmits<{ cerrar: [] }>()
const { guardarPaquete } = useIndicaciones()
const { toast } = useNotify()

const MEDS = '__meds__'
const categorias = Object.keys(EXAM_CATALOG)
const nombre = ref('')
const items = ref<ItemPaquete[]>([])
const cat = ref(categorias[0])
const busqueda = ref('')
const guardando = ref(false)

watch(
  () => props.paquete,
  (p) => {
    if (!p) return
    nombre.value = p === 'nuevo' ? '' : p.name
    items.value = p === 'nuevo' ? [] : p.items.map((x) => ({ ...x }))
    cat.value = categorias[0]
    busqueda.value = ''
  },
  { immediate: true }
)

const q = computed(() => busqueda.value.trim().toLowerCase())
const todosLosMeds = MED_GROUPS.flatMap((g) => g.meds.map((m) => ({ name: m.n, dose: m.d, route: g.r })))
const medsFiltrados = computed(() => todosLosMeds.filter((m) => m.name.toLowerCase().includes(q.value)))
const examenesFiltrados = computed(() => (EXAM_CATALOG[cat.value] || []).filter((e) => e.toLowerCase().includes(q.value)))
const examenesElegidos = computed(() => items.value.filter((x) => x.category !== 'medicamento'))
const medsElegidos = computed(() => items.value.filter((x) => x.category === 'medicamento'))

const tieneExamen = (n: string) => items.value.some((x) => x.name === n && x.category !== 'medicamento')
const tieneMed = (n: string) => items.value.some((x) => x.name === n && x.category === 'medicamento')

function toggleExamen(n: string): void {
  const i = items.value.findIndex((x) => x.name === n && x.category !== 'medicamento')
  if (i >= 0) items.value.splice(i, 1)
  else items.value.push({ name: n, category: CAT2KEY[cat.value] || 'laboratorio' })
}

function toggleMed(m: { name: string; dose: string; route: string }): void {
  const i = items.value.findIndex((x) => x.name === m.name && x.category === 'medicamento')
  if (i >= 0) items.value.splice(i, 1)
  else items.value.push({ name: m.name, category: 'medicamento', dose: m.dose, route: m.route })
}

function quitar(it: ItemPaquete): void {
  items.value = items.value.filter((x) => x !== it)
}

async function onGuardar(): Promise<void> {
  const n = nombre.value.trim()
  if (!n) return void toast('Ponele un nombre al paquete', 'err')
  if (!items.value.length) return void toast('Elegí al menos un examen', 'err')
  guardando.value = true
  try {
    await guardarPaquete(props.paquete && props.paquete !== 'nuevo' ? props.paquete.id : null, n, items.value)
  } catch (e) {
    toast('Error: ' + (e instanceof Error ? e.message : ''), 'err')
    return
  } finally {
    guardando.value = false
  }
  toast(`✓ Paquete "${n}" guardado`, 'ok')
  emit('cerrar')
}
</script>

<template>
  <Modal :open="!!paquete" size="xl" @update:open="emit('cerrar')">
    <template #header
      ><h2 class="u-fila u-gap-8"><Icon name="caja" :size="20" /> {{ paquete === 'nuevo' ? 'Crear' : 'Editar' }} paquete</h2></template
    >
    <div class="field"><label for="pkg-name">Nombre del paquete</label><input id="pkg-name" v-model="nombre" placeholder="Ej: Infarto, Gastroenteritis, Preoperatorio…" /></div>
    <div class="ind-cart">
      <div v-if="!items.length" class="ind-cart-empty">Elegí los exámenes y medicamentos del paquete abajo. Tocá para agregar/quitar.</div>
      <template v-if="examenesElegidos.length">
        <div class="ind-cart-h">Exámenes ({{ examenesElegidos.length }})</div>
        <div class="ind-cart-group">
          <span v-for="x in examenesElegidos" :key="'e' + x.name" class="ind-cart-chip"
            >{{ x.name }}<button title="Quitar" :aria-label="'Quitar ' + x.name" @click="quitar(x)"><Icon name="cerrar" :size="12" /></button
          ></span>
        </div>
      </template>
      <template v-if="medsElegidos.length">
        <div class="ind-cart-h u-mt-8">Medicamentos ({{ medsElegidos.length }})</div>
        <div class="ind-cart-group">
          <span v-for="x in medsElegidos" :key="'m' + x.name" class="ind-cart-chip"
            >{{ x.name }}{{ x.dose ? ' ' + x.dose : '' }}<button title="Quitar" :aria-label="'Quitar ' + x.name" @click="quitar(x)"><Icon name="cerrar" :size="12" /></button
          ></span>
        </div>
      </template>
    </div>
    <div class="section-label u-mt-14">Elegí exámenes y/o medicamentos</div>
    <div class="ind-tabs u-wrap">
      <button v-for="c in categorias" :key="c" type="button" class="ind-tab" :class="{ active: cat === c }" @click="cat = c">{{ c }}</button>
      <button type="button" class="ind-tab" :class="{ active: cat === MEDS }" @click="cat = MEDS">Medicamentos</button>
    </div>
    <input v-model="busqueda" class="search-input mpaq-buscar" placeholder="Buscar…" aria-label="Buscar en el catálogo" />
    <div class="ind-chips">
      <template v-if="cat === MEDS">
        <button v-for="m in medsFiltrados" :key="m.name + m.dose + m.route" type="button" class="ind-chip" :class="{ 'chip-on': tieneMed(m.name) }" @click="toggleMed(m)">
          {{ tieneMed(m.name) ? '✓' : '+' }} {{ m.name }} <b>{{ m.dose }}</b>
        </button>
        <div v-if="!medsFiltrados.length" class="doc-empty mpaq-vacio">Sin resultados.</div>
      </template>
      <template v-else>
        <button v-for="e in examenesFiltrados" :key="e" type="button" class="ind-chip" :class="{ 'chip-on': tieneExamen(e) }" @click="toggleExamen(e)">{{ tieneExamen(e) ? '✓' : '+' }} {{ e }}</button>
        <div v-if="!examenesFiltrados.length" class="doc-empty mpaq-vacio">Sin resultados.</div>
      </template>
    </div>
    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="emit('cerrar')">Cancelar</button>
      <button class="btn btn-primary" :disabled="guardando" @click="onGuardar">Guardar paquete</button>
    </template>
  </Modal>
</template>

<style scoped>
/* (0,2,0) le gana a `.search-input` (0,1,0) en margin-bottom. */
.mpaq-buscar{margin:10px 0}
/* (0,2,0) le gana a `.doc-empty` (0,1,0) en padding. */
.mpaq-vacio{padding:6px}
</style>
