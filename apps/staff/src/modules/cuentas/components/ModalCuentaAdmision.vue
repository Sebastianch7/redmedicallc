<script setup lang="ts">
/**
 * Detalle de la cuenta de una hospitalización — igual a `openCuentaAdmin()`/
 * `loadCuenta()` de index.html:10076-10090 y :8462-8483: cargos agrupados,
 * estado (validado por enfermería / pendiente), anular (dirección) e imprimir.
 */
import { computed, ref, watch } from 'vue'
import { Icon, Modal, useNotify } from '@redmedica/ui-kit'
import { fmtDateTime } from '@redmedica/date-utils'
import { tienePermiso } from '../../../core/roleAccess'
import { anularCargo, cargarCargos } from '../api'
import { agruparCargos, totalCargos, type CargoCuenta } from '../impresion'
import { useImprimirCuenta } from '../composables/useImprimirCuenta'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const props = defineProps<{ admId: string | null }>()
const emit = defineEmits<{ cerrar: []; cambio: [] }>()
const { toast } = useNotify()
const { imprimirCuentaAdmision } = useImprimirCuenta()

const cargos = ref<CargoCuenta[]>([])
const cargando = ref(false)
const error = ref(false)
const grupos = computed(() => agruparCargos(cargos.value))
const total = computed(() => totalCargos(cargos.value))
const moneda = computed(() => cargos.value[0]?.currency || 'USD')
const sinPrecio = computed(() => cargos.value.filter((c) => !Number(c.unit_price)).length)

async function cargar(): Promise<void> {
  if (!props.admId) return
  cargando.value = true
  error.value = false
  try {
    cargos.value = await cargarCargos({ admissionId: props.admId })
  } catch {
    error.value = true
  } finally {
    cargando.value = false
  }
}

watch(() => props.admId, cargar, { immediate: true })

async function onAnular(c: CargoCuenta): Promise<void> {
  if (!confirm('¿Anular este cargo de la cuenta?')) return
  try {
    await anularCargo(c.id)
  } catch (e) {
    toast('No se pudo anular: ' + (e instanceof Error ? e.message : ''), 'err')
    return
  }
  toast('Cargo anulado', 'ok')
  await cargar()
  emit('cambio')
}

async function onImprimir(detallada: boolean): Promise<void> {
  if (!props.admId) return
  const err = await imprimirCuentaAdmision(props.admId, detallada)
  if (err) toast(err, 'err')
}
</script>

<template>
  <Modal :open="!!admId" size="xl" @update:open="emit('cerrar')">
    <template #header><h2 class="u-fila u-gap-8"><Icon name="dinero" :size="20" /> Cuenta médica</h2></template>
    <div v-if="cargando" class="doc-empty">Cargando…</div>
    <div v-else-if="error" class="doc-empty">Error cargando la cuenta.</div>
    <div v-else-if="!cargos.length" class="doc-empty">Todavía no hay cargos. Los exámenes, medicamentos e imágenes que se soliciten se cargan acá automáticamente.</div>
    <template v-else>
      <div class="cuenta-total">
        <div><span>Total acumulado</span><b>{{ moneda }} {{ total.toFixed(2) }}</b></div>
        <div v-if="sinPrecio" class="cuenta-warn">⚠️ {{ sinPrecio }} ítem(s) sin precio cargado todavía (se suman en 0 hasta que subas la lista de precios)</div>
      </div>
      <template v-for="g in grupos" :key="g.categoria">
        <div class="cuenta-cat">{{ g.nombre }}</div>
        <div class="u-scroll-x">
          <table class="hm-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Descripción</th>
                <th>Cant.</th>
                <th>P. unit.</th>
                <th>Importe</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="c in g.cargos" :key="c.id">
                <td>{{ fmtDateTime(c.charged_at) }}</td>
                <td>
                  <b>{{ c.description }}</b>
                </td>
                <td>{{ c.quantity }}</td>
                <td>
                  <template v-if="Number(c.unit_price)">{{ moneda }} {{ Number(c.unit_price).toFixed(2) }}</template><span v-else class="u-tenue">—</span>
                </td>
                <td>{{ moneda }} {{ (Number(c.amount) || 0).toFixed(2) }}</td>
                <td class="u-nowrap">
                  <span v-if="c.status === 'validado'" class="badge-st cad-validado">✓ Validado</span>
                  <span v-else class="badge-st cad-pendiente">Pendiente</span>
                  <button v-if="tienePermiso('caja_ver')" class="btn btn-danger cad-anular" title="Anular" aria-label="Anular cargo" @click="onAnular(c)">✕</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="cuenta-sub">
          Subtotal {{ g.nombre }}: <b>{{ moneda }} {{ g.subtotal.toFixed(2) }}</b>
        </div>
      </template>
      <NotaAyuda class="u-mt-14">
        La <b>validación</b> la hace <b>enfermería</b> desde su acceso cuando administra/realiza cada ítem. Acá (Administración) se ve el estado y el total: lo <b>validado</b> está listo para cobrar.
      </NotaAyuda>
    </template>
    <template #footer>
      <button class="btn btn-ghost" @click="onImprimir(false)"><Icon name="imprimir" :size="16" /> Imprimir resumen</button>
      <button class="btn btn-primary" @click="onImprimir(true)"><Icon name="imprimir" :size="16" /> Imprimir cuenta detallada</button>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="emit('cerrar')">Cerrar</button>
    </template>
  </Modal>
</template>

<style scoped>
/* (0,2,0) le gana a `.badge-st` (0,1,0) en padding, border-radius y font-size. */
.cad-validado,.cad-pendiente{color:#fff;padding:1px 8px;border-radius:10px;font-size:11px}
.cad-validado{background:#1c7a4a}
.cad-pendiente{background:#e5b53a}
/* (0,2,0) le gana a `.btn` (0,1,0) en padding. */
.cad-anular{padding:1px 7px;margin-left:4px}
</style>
