<script setup lang="ts">
/**
 * "Farmacia" — igual al bloque `admp-farmacia` de `loadFarmacia()`
 * (index.html:10254-10320): KPIs de resumen + tarjeta por artículo con sus
 * lotes. "+ Nuevo artículo" reusa el modal de Inventario (`useInventario`).
 */
import { onMounted } from 'vue'
import { Icon, useNotify } from '@redmedica/ui-kit'
import { fmtDate } from '@redmedica/date-utils'
import { F_EST } from '../constants'
import { useFarmacia } from '../composables/useFarmacia'
import { useInventario } from '../composables/useInventario'
import ModalIngresoFarmacia from './ModalIngresoFarmacia.vue'
import ModalEntregaFarmacia from './ModalEntregaFarmacia.vue'
import ModalInventarioItem from './ModalInventarioItem.vue'
import type { ArticuloFarmacia } from '../types'

const { estado, cargando, cargar, abrirIngreso, abrirEntrega } = useFarmacia()
const { abrirNuevo: abrirNuevoInventario } = useInventario()
const { toast } = useNotify()

function claseArticulo(a: ArticuloFarmacia): string {
  const critico = (a.lotes || []).some((l) => l.estado === 'vencido')
  if (critico) return 'mal'
  const ojo = (a.lotes || []).some((l) => l.estado === 'por_vencer')
  return ojo ? 'ojo' : ''
}

async function onRefrescar(): Promise<void> {
  await cargar()
  toast('Actualizado', 'ok')
}

onMounted(cargar)
</script>

<template>
  <div v-if="cargando" class="doc-empty">Cargando farmacia…</div>
  <div v-else-if="!estado" class="doc-empty">No se pudo cargar.</div>
  <template v-else>
    <div class="f-kpis">
      <div class="fk"><div class="fk-n farm-n">{{ estado.resumen.articulos }}</div><div class="fk-t">Artículos</div></div>
      <div class="fk"><div class="fk-n" :style="{ color: estado.resumen.bajo_minimo ? '#a01c1c' : 'var(--ink-soft)' }">{{ estado.resumen.bajo_minimo }}</div><div class="fk-t">Bajo mínimo</div></div>
      <div class="fk"><div class="fk-n" :style="{ color: estado.resumen.por_vencer ? '#8a5300' : 'var(--ink-soft)' }">{{ estado.resumen.por_vencer }}</div><div class="fk-t">Por vencer (90 d)</div></div>
      <div class="fk"><div class="fk-n" :style="{ color: estado.resumen.vencidos ? '#a01c1c' : 'var(--ink-soft)' }">{{ estado.resumen.vencidos }}</div><div class="fk-t">Vencidos</div></div>
    </div>

    <div v-if="estado.resumen.vencidos" class="note note-err u-mb-12">
      <b>⚠ Hay {{ estado.resumen.vencidos }} lote{{ estado.resumen.vencidos === 1 ? '' : 's' }} vencido{{ estado.resumen.vencidos === 1 ? '' : 's' }} con stock.</b>
      No se pueden dispensar: sacalos de circulación y registralos como merma.
    </div>

    <div class="farm-acciones">
      <button class="btn btn-primary" @click="abrirNuevoInventario">+ Nuevo artículo</button>
      <button class="btn" @click="onRefrescar"><Icon name="refrescar" :size="16" /> Actualizar</button>
    </div>

    <div v-if="!estado.articulos.length" class="doc-empty">Sin artículos todavía. Agregá el primero.</div>
    <div v-for="a in estado.articulos" :key="a.id" class="f-art" :class="claseArticulo(a)">
      <div class="f-art-h">
        <div>
          <div class="f-art-n">{{ a.nombre }} <span v-if="a.bajo_minimo" class="f-tag mal">bajo mínimo</span></div>
          <div class="f-art-s">{{ a.presentacion || a.categoria || '' }}{{ a.unidad ? ' · ' + a.unidad : '' }}</div>
        </div>
        <div class="f-art-total">
          <div class="n" :style="{ color: a.bajo_minimo ? '#a01c1c' : 'var(--primary-dark)' }">{{ a.total }}</div>
          <div class="t">mínimo {{ a.minimo }}</div>
        </div>
      </div>
      <div class="f-lotes">
        <div v-if="!a.lotes.length" class="f-vacio">Sin stock cargado.</div>
        <div v-for="(l, i) in a.lotes" :key="i" class="f-lote">
          <span class="f-tag" :style="{ color: (F_EST[l.estado] || F_EST.sin_fecha).c, background: (F_EST[l.estado] || F_EST.sin_fecha).bg }">{{ (F_EST[l.estado] || F_EST.sin_fecha).t }}</span>
          <b>{{ l.lote }}</b>
          <span class="f-lote-v">{{ l.vencimiento ? 'vence ' + fmtDate(l.vencimiento) : 'sin vencimiento' }}</span>
          <span class="f-lote-c">{{ l.cantidad }}</span>
        </div>
      </div>
      <div class="f-acciones">
        <button class="btn btn-primary farm-btn" @click="abrirIngreso(a.id, a.nombre)"><Icon name="caja" :size="16" /> Recibir mercadería</button>
        <button class="btn farm-btn" @click="abrirEntrega(a.id, a.nombre)"><Icon name="receta" :size="16" /> Entregar</button>
      </div>
    </div>
  </template>

  <ModalIngresoFarmacia />
  <ModalEntregaFarmacia />
  <ModalInventarioItem />
</template>

<style scoped>
.farm-n{color:var(--primary-dark)}
.farm-acciones{display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap}
.farm-btn{padding:4px 12px;font-size:12.5px}
</style>
