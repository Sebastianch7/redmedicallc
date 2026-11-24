<script setup lang="ts">
/**
 * "Lista de precios" — igual al bloque `admp-precios` de `loadPrecios()`
 * (index.html:9446-9467): agrupada por categoría, con acciones gateadas a
 * `admin`/`caja` (`puedeEditar`, mismo criterio que el original).
 */
import { computed, onMounted } from 'vue'
import { Icon, useNotify } from '@redmedica/ui-kit'
import { PRECIO_CATS } from '../constants'
import { usePrecios } from '../composables/usePrecios'
import ModalPrecioEditor from './ModalPrecioEditor.vue'
import ModalImportarPrecios from './ModalImportarPrecios.vue'
import BloqueConvenios from './BloqueConvenios.vue'
import type { PriceItem } from '../types'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { lista, cargando, puedeEditar, abrirNuevo, abrirEditar, activar, abrirImportar, exportarCsv, cargar } = usePrecios()
const { toast } = useNotify()

const porCategoria = computed(() => {
  const m: Record<string, PriceItem[]> = {}
  for (const p of lista.value) {
    const c = p.category || 'otro'
    ;(m[c] = m[c] || []).push(p)
  }
  return m
})
const categoriasOrdenadas = computed(() => Object.keys(porCategoria.value).sort())

async function onActivar(p: PriceItem): Promise<void> {
  await activar(p.id, !p.active)
  toast(p.active ? 'Desactivado' : 'Activado', 'ok')
}

onMounted(cargar)
</script>

<template>
  <div v-if="cargando" class="doc-empty">Cargando…</div>
  <template v-else>
    <NotaAyuda class="u-mb-14">
      <b>Por qué importa.</b> Cuando un médico indica un examen o un medicamento, el sistema busca el precio acá para cargarlo a la cuenta del paciente.
      <b>Lo que no está en esta lista se carga en cero</b> — el sistema avisa, pero alguien tiene que ponerle el monto después.<br />
      Cargá esta lista antes de atender al primer paciente.
    </NotaAyuda>
    <div v-if="puedeEditar" class="precios-acciones">
      <button class="btn btn-primary" @click="abrirNuevo">+ Agregar precio</button>
      <button class="btn" @click="abrirImportar"><Icon name="historia" :size="16" /> Pegar desde Excel</button>
      <button class="btn btn-ghost" @click="exportarCsv"><Icon name="descargar" :size="16" /> Descargar la lista</button>
    </div>

    <div v-if="!lista.length" class="note note-info precios-vacia">
      <b>La lista está vacía.</b> Todo lo que se cargue a una cuenta va a entrar en cero hasta que cargues los precios.
    </div>
    <div v-for="cat in categoriasOrdenadas" :key="cat" class="card u-mb-14">
      <div class="card-c u-p-0">
        <div class="precios-cat-cab">
          {{ PRECIO_CATS[cat] || cat }} <span class="u-fw4 u-suave">· {{ porCategoria[cat].length }}</span>
        </div>
        <table class="audit-table">
          <thead>
            <tr>
              <th>Ítem</th>
              <th>Precio</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in porCategoria[cat]" :key="p.id" :style="p.active ? '' : 'opacity:.5'">
              <td><b>{{ p.name }}</b><div v-if="p.code" class="u-fs-11 u-suave">{{ p.code }}</div></td>
              <td class="u-nowrap"><b>{{ p.currency || 'USD' }} {{ Number(p.price || 0).toFixed(2) }}</b></td>
              <td>
                <span v-if="p.active" class="pill-status precios-activo">Activo</span>
                <span v-else class="pill-status precios-inactivo">Inactivo</span>
              </td>
              <td>
                <template v-if="puedeEditar">
                  <button class="btn btn-ghost precios-btn-chico" @click="abrirEditar(p.id)">Editar</button>
                  <button class="btn btn-ghost precios-btn-chico" @click="onActivar(p)">{{ p.active ? 'Desactivar' : 'Activar' }}</button>
                </template>
                <span v-else class="u-fs-11 u-tenue">Solo lectura</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <BloqueConvenios />
  </template>

  <ModalPrecioEditor />
  <ModalImportarPrecios />
</template>

<style scoped>
.precios-acciones{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px}
.precios-vacia{background:#fde8e6;border-color:#f0b4ae;color:#a11}
.precios-cat-cab{padding:10px 14px;border-bottom:1px solid var(--border, #eee);font-weight:700;font-family:var(--font-display)}
.precios-activo{color:#0b6b3a;background:#e3f5ea}
.precios-inactivo{color:#888;background:#eee}
.precios-btn-chico{padding:4px 10px}
</style>
