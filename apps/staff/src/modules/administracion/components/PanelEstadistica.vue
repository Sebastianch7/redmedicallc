<script setup lang="ts">
/**
 * "Estadístico mensual" — funcionalidad nueva (2026-10-09, ALCANCE_MVP.md
 * Prueba 2.5). Atenciones del período por diagnóstico CIE-10 (y SNOMED CT),
 * sexo, tramo de edad quinquenal (como los REM), capítulo, previsión y
 * profesional. Lo calcula la base (`reporte_estadistico`, permiso
 * `adm_estadistica`); acá solo se muestra y se descarga en CSV.
 */
import { computed, onMounted, ref } from 'vue'
import { cargarReporteEstadistico } from '../api'
import { csvAtenciones, csvDiagnosticos, mesAnterior, rangoDeMes } from '../estadistica'
import type { ReporteEstadistico } from '../types'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const inicial = mesAnterior(new Date())
const mes = ref(inicial.desde.slice(0, 7))
const desde = ref(inicial.desde)
const hasta = ref(inicial.hasta)
const datos = ref<ReporteEstadistico | null>(null)
const cargando = ref(false)
const error = ref<string | null>(null)
const verTodos = ref(false)

const ORIGEN: Record<string, string> = { consulta: 'Consultas', urgencia: 'Urgencias', hospitalizacion: 'Hospitalizaciones' }

const pctCodificado = computed(() => {
  const r = datos.value?.resumen
  return r && r.atenciones ? Math.round((r.con_diagnostico_codificado / r.atenciones) * 100) : null
})
const diagnosticos = computed(() => (verTodos.value ? datos.value?.por_diagnostico ?? [] : (datos.value?.por_diagnostico ?? []).slice(0, 25)))
const maxCapitulo = computed(() => Math.max(1, ...(datos.value?.por_capitulo ?? []).map((c) => c.total)))

async function cargar(): Promise<void> {
  cargando.value = true
  error.value = null
  try {
    datos.value = await cargarReporteEstadistico(desde.value, hasta.value)
  } catch (e) {
    datos.value = null
    error.value = e instanceof Error ? e.message : 'No se pudo calcular.'
  } finally {
    cargando.value = false
  }
}

function elegirMes(): void {
  if (!mes.value) return
  const r = rangoDeMes(mes.value)
  desde.value = r.desde
  hasta.value = r.hasta
  void cargar()
}

function descargar(nombre: string, contenido: string): void {
  const url = URL.createObjectURL(new Blob([contenido], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function descargarDiagnosticos(): void {
  if (datos.value) descargar('estadistico-diagnosticos-' + desde.value + '_' + hasta.value + '.csv', csvDiagnosticos(datos.value))
}
function descargarAtenciones(): void {
  if (datos.value) descargar('estadistico-atenciones-' + desde.value + '_' + hasta.value + '.csv', csvAtenciones(datos.value))
}

onMounted(cargar)
</script>

<template>
  <NotaAyuda class="u-mb-14">
    <b>Cómo se arma.</b> Cuenta las consultas, urgencias y hospitalizaciones del período (fecha de la atención, en la hora de la clínica). Los diagnósticos salen de las líneas con código
    <b>CIE-10</b> (o SNOMED CT) que el profesional agrega con el botón <b>CIE-10</b> de cada atención; una atención sin código cuenta en los totales pero no en la tabla de diagnósticos.
    La edad es la del paciente el día de la atención, en tramos de 5 años como los REM.
  </NotaAyuda>

  <div class="es-filtros">
    <div><label for="es-mes" class="u-fs-12 u-bloque">Mes</label><input id="es-mes" v-model="mes" type="month" @change="elegirMes" /></div>
    <div><label for="es-desde" class="u-fs-12 u-bloque">Desde</label><input id="es-desde" v-model="desde" type="date" /></div>
    <div><label for="es-hasta" class="u-fs-12 u-bloque">Hasta</label><input id="es-hasta" v-model="hasta" type="date" /></div>
    <button class="btn btn-primary" @click="cargar">Ver</button>
    <div class="spacer u-flex-1"></div>
    <button class="btn btn-ghost" :disabled="!datos" @click="descargarDiagnosticos">Descargar diagnósticos (CSV)</button>
    <button class="btn btn-ghost" :disabled="!datos" @click="descargarAtenciones">Descargar atenciones (CSV)</button>
  </div>

  <div v-if="cargando" class="doc-empty">Calculando…</div>
  <div v-else-if="error" class="doc-empty">{{ error }}</div>
  <template v-else-if="datos">
    <div class="es-tarjetas">
      <div class="es-tarjeta"><div class="es-n">{{ datos.resumen.atenciones }}</div><div class="es-t">Atenciones</div></div>
      <div class="es-tarjeta"><div class="es-n">{{ datos.resumen.pacientes }}</div><div class="es-t">Pacientes distintos</div></div>
      <div v-for="(n, o) in datos.resumen.por_origen" :key="o" class="es-tarjeta">
        <div class="es-n">{{ n }}</div>
        <div class="es-t">{{ ORIGEN[o] || o }}</div>
      </div>
      <div class="es-tarjeta">
        <div class="es-n" :style="{ color: pctCodificado === null ? 'var(--ink)' : pctCodificado >= 80 ? '#0b6b3a' : pctCodificado >= 50 ? '#b26a00' : '#b0413e' }">
          {{ pctCodificado ?? '—' }}<template v-if="pctCodificado !== null">%</template>
        </div>
        <div class="es-t">Con diagnóstico codificado</div>
        <div class="es-s">{{ datos.resumen.con_diagnostico_codificado }} de {{ datos.resumen.atenciones }}</div>
      </div>
    </div>

    <div class="card es-mb16">
      <div class="card-h">Diagnósticos ({{ datos.por_diagnostico.length }} códigos)</div>
      <div class="card-c u-p-0 u-scroll-x">
        <table class="audit-table es-tabla">
          <thead>
            <tr>
              <th>Código</th>
              <th>Diagnóstico</th>
              <th class="u-centro">Total</th>
              <th class="u-centro">Principal</th>
              <th class="u-centro">Hombres</th>
              <th class="u-centro">Mujeres</th>
              <th class="u-centro">Sin dato</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="d in diagnosticos" :key="d.sistema + d.codigo">
              <td class="es-cod">{{ d.sistema === 'SNOMED-CT' ? 'SCT ' : '' }}{{ d.codigo }}</td>
              <td>{{ d.descripcion }}</td>
              <td class="u-centro"><b>{{ d.total }}</b></td>
              <td class="u-centro">{{ d.como_principal }}</td>
              <td class="u-centro">{{ d.hombres }}</td>
              <td class="u-centro">{{ d.mujeres }}</td>
              <td class="u-centro">{{ d.sexo_sin_dato }}</td>
            </tr>
            <tr v-if="!datos.por_diagnostico.length">
              <td colspan="7" class="u-centro u-suave">Ninguna atención del período tiene diagnóstico codificado.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="datos.por_diagnostico.length > 25" class="es-vermas">
        <button class="btn btn-ghost" @click="verTodos = !verTodos">{{ verTodos ? 'Ver los 25 más frecuentes' : 'Ver los ' + datos.por_diagnostico.length + ' códigos' }}</button>
        <span class="u-fs-12 u-suave"> · El desglose por tramo de edad de cada código va en el CSV.</span>
      </div>
    </div>

    <div class="es-grid">
      <div class="card">
        <div class="card-h">Por tramo de edad y sexo</div>
        <div class="card-c u-p-0 u-scroll-x">
          <table class="audit-table">
            <thead>
              <tr><th>Edad</th><th class="u-centro">Hombres</th><th class="u-centro">Mujeres</th><th class="u-centro">Sin dato</th><th class="u-centro">Total</th></tr>
            </thead>
            <tbody>
              <tr v-for="t in datos.por_tramo_sexo" :key="t.tramo">
                <td>{{ t.tramo }}</td>
                <td class="u-centro">{{ t.hombres }}</td>
                <td class="u-centro">{{ t.mujeres }}</td>
                <td class="u-centro">{{ t.sin_dato }}</td>
                <td class="u-centro"><b>{{ t.total }}</b></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-h">Por capítulo CIE-10</div>
        <div class="card-c">
          <div v-for="c in datos.por_capitulo" :key="c.capitulo" class="u-mb-8">
            <div class="es-cap"><span>{{ c.capitulo }}</span><b>{{ c.total }}</b></div>
            <div class="es-track"><div :style="{ width: (c.total / maxCapitulo) * 100 + '%' }"></div></div>
          </div>
          <div v-if="!datos.por_capitulo.length" class="u-suave u-fs-13">Sin diagnósticos codificados.</div>
        </div>
      </div>

      <div class="card">
        <div class="card-h">Por previsión</div>
        <div class="card-c u-p-0">
          <table class="audit-table">
            <thead><tr><th>Previsión</th><th class="u-centro">Atenciones</th><th class="u-centro">Pacientes</th></tr></thead>
            <tbody>
              <tr v-for="p in datos.por_prevision" :key="p.prevision"><td>{{ p.prevision }}</td><td class="u-centro">{{ p.atenciones }}</td><td class="u-centro">{{ p.pacientes }}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-h">Por profesional</div>
        <div class="card-c u-p-0">
          <table class="audit-table">
            <thead><tr><th>Profesional</th><th class="u-centro">Atenciones</th><th class="u-centro">Codificadas</th></tr></thead>
            <tbody>
              <tr v-for="p in datos.por_profesional" :key="p.profesional"><td>{{ p.profesional }}</td><td class="u-centro">{{ p.atenciones }}</td><td class="u-centro">{{ p.codificadas }}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </template>
</template>

<style scoped>
.es-tarjeta {
  flex: 1;
  min-width: 130px;
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 12px 14px;
  background: var(--surface);
}
.es-n {
  font-size: 26px;
  font-weight: 700;
  line-height: 1;
}
.es-t {
  font-size: 12px;
  color: var(--ink-soft);
  margin-top: 4px;
}
.es-s {
  font-size: 11px;
  color: var(--ink-faint);
  margin-top: 2px;
}
.es-track {
  height: 7px;
  border-radius: 4px;
  background: var(--surface-2);
  overflow: hidden;
  margin-top: 3px;
}
.es-track > div {
  height: 100%;
  background: var(--primary);
}
.es-filtros{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;margin-bottom:16px}
.es-tarjetas{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:18px}
.es-mb16{margin-bottom:16px}
.es-tabla{min-width:760px}
.es-cod{font-family:monospace;font-weight:700;color:var(--primary);white-space:nowrap}
.es-vermas{padding:8px 12px}
.es-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px}
.es-cap{font-size:12.5px;display:flex;justify-content:space-between;gap:8px}
</style>
