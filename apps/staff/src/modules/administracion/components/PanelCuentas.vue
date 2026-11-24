<script setup lang="ts">
/** "Cuentas médicas" — igual a `loadAdminCuentas()` de index.html:10055-10074: cuentas de los pacientes hospitalizados con cargos. */
import { onMounted, ref } from 'vue'
import { fmtDate } from '@redmedica/date-utils'
import { titleCase } from '../../../core/titleCase'
import { cargarCuentasAdmisiones, type ResumenCuentaAdmision } from '../../cuentas/api'
import ModalCuentaAdmision from '../../cuentas/components/ModalCuentaAdmision.vue'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const filas = ref<ResumenCuentaAdmision[]>([])
const cargando = ref(true)
const error = ref(false)
const abierta = ref<string | null>(null)

async function cargar(): Promise<void> {
  try {
    filas.value = await cargarCuentasAdmisiones()
    error.value = false
  } catch {
    error.value = true
  } finally {
    cargando.value = false
  }
}

onMounted(cargar)
</script>

<template>
  <div v-if="cargando" class="doc-empty">Cargando…</div>
  <div v-else-if="error" class="doc-empty">No se pudieron cargar las cuentas.</div>
  <template v-else>
    <NotaAyuda class="u-mb-12">
      Cuentas de los pacientes hospitalizados. <b>Validado</b> = confirmado por enfermería (listo para cobrar). <b>Pendiente</b> = cargado pero enfermería aún no confirmó. Tocá una fila para ver el
      detalle.
    </NotaAyuda>
    <div class="er-table-wrap ctas-wrap">
      <table class="er-table">
        <thead>
          <tr>
            <th>Cédula</th>
            <th>Paciente</th>
            <th>Ingreso</th>
            <th>Estado</th>
            <th>Validado</th>
            <th>Pendiente</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in filas" :key="a.id" class="er-row" tabindex="0" @click="abierta = a.id" @keydown.enter="abierta = a.id">
            <td>{{ a.paciente.document || '—' }}</td>
            <td>
              <b>{{ titleCase(a.paciente.name || '—') }}</b>
            </td>
            <td>{{ fmtDate(a.admitted_at) }}</td>
            <td>
              <span v-if="a.status === 'alta'" class="pill-status">Alta</span>
              <span v-else class="pill-status ctas-hosp">Hospitalizado</span>
            </td>
            <td>USD {{ a.validado.toFixed(2) }}</td>
            <td class="ctas-pend">USD {{ a.pendiente.toFixed(2) }}</td>
            <td>
              <b>USD {{ a.total.toFixed(2) }}</b>
            </td>
          </tr>
          <tr v-if="!filas.length">
            <td colspan="7" class="ctas-vacio">No hay cuentas con cargos todavía.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </template>
  <ModalCuentaAdmision :adm-id="abierta" @cerrar="abierta = null" @cambio="cargar" />
</template>

<style scoped>
.ctas-wrap{border:1px solid var(--border);border-radius:10px;overflow:auto}
.ctas-hosp{background:var(--primary-tint);color:var(--primary-dark);border-color:transparent}
.ctas-pend{color:var(--accent)}
.ctas-vacio{padding:20px;text-align:center;color:var(--ink-soft)}
</style>
