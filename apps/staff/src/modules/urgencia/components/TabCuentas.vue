<script setup lang="ts">
/**
 * "Cuentas" — igual a `loadCuentaER()` de index.html:6780-6799: los cargos
 * (`billing_charges`) que se generan por efecto colateral de pedir
 * exámenes/medicamentos (`cargar_a_cuenta`). Anular un cargo (dirección,
 * `anularCargo()`) e imprimir resumen/detalle (`printCuentaER()`) usan el
 * módulo compartido `modules/cuentas` (T5.13).
 */
import { onMounted, watch } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { fmtDate } from '@redmedica/date-utils'
import { tienePermiso } from '../../../core/roleAccess'
import { useFichaER } from '../composables/useFichaER'
import { useCuentaER } from '../composables/useCuentaER'
import { anularCargo } from '../../cuentas/api'
import { useImprimirCuenta } from '../../cuentas/composables/useImprimirCuenta'

const { visita } = useFichaER()
const { cargando, moneda, grupos, total, cargar } = useCuentaER()
const { toast } = useNotify()

onMounted(() => visita.value && cargar(visita.value.id))
watch(
  () => visita.value?.id,
  () => visita.value && cargar(visita.value.id)
)

const { imprimirCuentaUrgencia } = useImprimirCuenta()

async function onAnular(id: string): Promise<void> {
  if (!visita.value || !confirm('¿Anular este cargo de la cuenta?')) return
  try {
    await anularCargo(id)
  } catch (e) {
    toast('No se pudo anular: ' + (e instanceof Error ? e.message : ''), 'err')
    return
  }
  toast('Cargo anulado', 'ok')
  await cargar(visita.value.id)
}

async function onImprimir(detallada: boolean): Promise<void> {
  if (!visita.value) return
  const err = await imprimirCuentaUrgencia(visita.value.id, detallada)
  if (err) toast(err, 'err')
}
</script>

<template>
  <div class="er-pane">
    <div v-if="cargando" class="doc-empty">Cargando…</div>
    <div v-else-if="!grupos.length" class="doc-empty">Todavía no hay cargos en esta urgencia. Se van sumando a medida que se piden exámenes, medicamentos y procedimientos.</div>
    <template v-else>
      <div v-for="g in grupos" :key="g.categoria" class="u-mb-8">
        <div class="cta-cat">{{ g.nombre }}</div>
        <table class="hm-table">
          <tbody>
            <tr v-for="c in g.filas" :key="c.id">
              <td class="ht-date">{{ fmtDate(c.charged_at) }}</td>
              <td>{{ c.description }}</td>
              <td class="u-centro">{{ c.quantity }}</td>
              <td class="u-derecha">{{ c.currency }} {{ (Number(c.amount) || 0).toFixed(2) }}</td>
              <td v-if="tienePermiso('caja_ver')" class="u-derecha"><button class="btn btn-danger cta-btn-anular" title="Anular" aria-label="Anular cargo" @click="onAnular(c.id)">×</button></td>
            </tr>
            <tr class="cta-subtotal">
              <td colspan="3" class="u-derecha"><b>Subtotal {{ g.nombre }}</b></td>
              <td class="u-derecha"><b>{{ moneda }} {{ g.subtotal.toFixed(2) }}</b></td>
              <td v-if="tienePermiso('caja_ver')"></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="cta-total-line"><span>TOTAL</span><span>{{ moneda }} {{ total.toFixed(2) }}</span></div>
      <div class="p-add">
        <button class="btn btn-ghost" @click="onImprimir(false)">Imprimir resumen</button>
        <button class="btn btn-primary" @click="onImprimir(true)">Imprimir cuenta detallada</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.cta-btn-anular{padding:2px 7px}
.cta-subtotal{background:var(--primary-tint)}
</style>
