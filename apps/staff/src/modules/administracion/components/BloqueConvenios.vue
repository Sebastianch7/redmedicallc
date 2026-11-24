<script setup lang="ts">
/**
 * Convenios y tarifas por previsión: con qué previsiones atiende la clínica por convenio y cuánto cobra la consulta
 * en cada una. El paciente elige su previsión antes de ver las horas y ve este precio; la cita lo guarda.
 */
import { computed, onMounted, ref } from 'vue'
import { useNotify } from '@redmedica/ui-kit'
import { useConvenios } from '../composables/useConvenios'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { filas, moneda, cargando, guardando, puedeEditar, cargar, guardar, nombre } = useConvenios()
const { professionals, cargarProfesionales } = useProfesionales()
const { toast } = useNotify()
const abierta = ref<string | null>(null)

const conConvenio = computed(() => filas.value.filter((f) => f.convenio).length)

async function onGuardar(): Promise<void> {
  const r = await guardar()
  if (!r.ok) return void toast(r.error || 'No se pudo guardar', 'err')
  toast(r.cambios ? 'Convenios y tarifas guardados' : 'No había cambios', 'ok')
}

onMounted(() => {
  void cargar()
  if (!professionals.value.length) void cargarProfesionales()
})
</script>

<template>
  <div class="card u-mt-22">
    <div class="card-c">
      <h3 class="conv-tit">Convenios y tarifas por previsión</h3>
      <NotaAyuda class="u-mb-12">
        El paciente elige su previsión <b>antes de ver las horas</b> y ve el precio que le corresponde. Con convenio se cobra la tarifa de acá
        (o la del profesional, si tiene una propia); sin convenio, o si dejás la tarifa vacía, se cobra el <b>precio particular</b> del profesional.
      </NotaAyuda>

      <div v-if="cargando" class="doc-empty">Cargando…</div>
      <div v-else-if="!filas.length" class="doc-empty">No hay previsiones cargadas para el país de la clínica.</div>
      <template v-else>
        <div class="conv-barra">
          <span class="u-fs-13 u-suave">{{ conConvenio }} con convenio</span>
          <div class="spacer"></div>
          <label class="u-fs-13 u-fila u-gap-6">
            Moneda de las tarifas
            <select v-model="moneda" :disabled="!puedeEditar" class="conv-moneda">
              <option>USD</option>
              <option>VES</option>
              <option>CLP</option>
            </select>
          </label>
        </div>
        <table class="audit-table conv-tabla">
          <thead>
            <tr>
              <th class="conv-col-110">Convenio</th>
              <th>Previsión</th>
              <th class="conv-col-190">Consulta ({{ moneda }})</th>
              <th class="conv-col-150"></th>
            </tr>
          </thead>
          <tbody>
            <template v-for="f in filas" :key="f.prevision">
              <tr :class="{ 'conv-off': !f.convenio }">
                <td>
                  <label class="check-row u-m-0">
                    <input v-model="f.convenio" type="checkbox" :disabled="!puedeEditar" :aria-label="'Convenio con ' + nombre(f.prevision)" />
                    <span>{{ f.convenio ? 'Sí' : 'No' }}</span>
                  </label>
                </td>
                <td><b>{{ nombre(f.prevision) }}</b></td>
                <td>
                  <input
                    v-model="f.tarifa"
                    inputmode="decimal"
                    :disabled="!puedeEditar || !f.convenio"
                    :placeholder="f.convenio ? 'Particular' : 'Sin convenio'"
                    :aria-label="'Tarifa de la consulta con ' + nombre(f.prevision)"
                  />
                </td>
                <td>
                  <button v-if="f.convenio" class="btn btn-ghost conv-btn-chico" @click="abierta = abierta === f.prevision ? null : f.prevision">
                    {{ abierta === f.prevision ? 'Ocultar' : 'Por profesional' }}
                    <span v-if="Object.values(f.porProfesional).some((v) => v.trim())"> ·{{ Object.values(f.porProfesional).filter((v) => v.trim()).length }}</span>
                  </button>
                </td>
              </tr>
              <tr v-if="abierta === f.prevision && f.convenio" class="conv-sub">
                <td></td>
                <td colspan="3">
                  <div class="conv-ayuda">Solo si algún profesional cobra distinto que la clínica con {{ nombre(f.prevision) }}. Vacío = la tarifa de la clínica.</div>
                  <div v-for="p in professionals" :key="p.id" class="conv-prof">
                    <span>{{ p.name }}<span v-if="p.specialty" class="u-suave"> · {{ p.specialty }}</span></span>
                    <input v-model="f.porProfesional[p.id]" inputmode="decimal" :disabled="!puedeEditar" :placeholder="f.tarifa || 'Particular'" :aria-label="'Tarifa de ' + p.name" />
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
        <div v-if="puedeEditar" class="conv-acciones">
          <button class="btn btn-primary" :disabled="guardando" @click="onGuardar">{{ guardando ? 'Guardando…' : 'Guardar convenios y tarifas' }}</button>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.conv-tabla input:not([type='checkbox']) {
  width: 100%;
}
.conv-off td {
  color: var(--ink-soft);
}
.conv-sub td {
  background: var(--surface-2);
}
.conv-prof {
  display: flex;
  gap: 10px;
  align-items: center;
  justify-content: space-between;
  padding: 4px 0;
}
.conv-prof input {
  width: 150px !important;
}
.conv-tit{font-family:var(--font-display);margin:0 0 6px}
.conv-barra{display:flex;gap:10px;align-items:center;margin-bottom:10px;flex-wrap:wrap}
.conv-moneda{width:auto}
.conv-col-110{width:110px}
.conv-col-190{width:190px}
.conv-col-150{width:150px}
.conv-btn-chico{padding:4px 10px}
.conv-ayuda{font-size:12px;color:var(--ink-soft);margin-bottom:6px}
.conv-acciones{display:flex;justify-content:flex-end;margin-top:12px}
</style>
