<script setup lang="ts">
/**
 * "Rendimiento de agenda" — igual a `loadRendimiento()`/`rdRango()` de
 * index.html:9589-9698. Tiene su propio rango (por defecto, los últimos 30
 * días), igual al original; los números los calcula la base
 * (`agenda_indicadores`).
 */
import { onMounted, ref } from 'vue'
import { ymd } from '../../agenda/fechaCalendario'
import { cargarIndicadoresAgenda, type IndicadoresAgenda } from '../api'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const hoy = new Date()
const desde = ref(ymd(new Date(hoy.getTime() - 29 * 86400000)))
const hasta = ref(ymd(hoy))
const datos = ref<IndicadoresAgenda | null>(null)
const cargando = ref(false)
const error = ref<string | null>(null)

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : null)
const colorSemaforo = (v: number | null | undefined, rojo: number, ambar: number) => (v == null ? 'var(--ink)' : v >= rojo ? '#b0413e' : v >= ambar ? '#b26a00' : '#0b6b3a')
const colorOcupacion = (v: number | null) => (v === null ? '#8d948e' : v >= 75 ? '#b0413e' : v >= 40 ? '#0b6b3a' : '#b26a00')

async function cargar(): Promise<void> {
  cargando.value = true
  error.value = null
  try {
    datos.value = await cargarIndicadoresAgenda(desde.value, hasta.value)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No se pudo calcular.'
  } finally {
    cargando.value = false
  }
}

function rango(dias: number): void {
  const h = new Date()
  hasta.value = ymd(h)
  desde.value = ymd(new Date(h.getTime() - (dias - 1) * 86400000))
  void cargar()
}

onMounted(cargar)
</script>

<template>
  <NotaAyuda class="u-mb-14">
    <b>Cómo leerlo.</b> <b>Ocupación</b> es cuántas de las horas que el profesional tiene abiertas en su agenda están realmente ocupadas — si está muy baja, sobra agenda o falta difusión.
    <b>No vinieron</b> es el porcentaje de pacientes que faltaron sin avisar. <b>Espera</b> se mide desde que el paciente llega hasta que entra a la consulta.<br />
    Los números salen del horario de atención cargado en <b>Agenda → Horarios</b>. Sin horario cargado no se puede calcular la ocupación.
  </NotaAyuda>
  <div class="rd-filtros">
    <div><label for="rd-desde" class="u-fs-12 u-bloque">Desde</label><input id="rd-desde" v-model="desde" type="date" /></div>
    <div><label for="rd-hasta" class="u-fs-12 u-bloque">Hasta</label><input id="rd-hasta" v-model="hasta" type="date" /></div>
    <button class="btn btn-primary" @click="cargar">Ver</button>
    <button class="btn btn-ghost" @click="rango(30)">Últimos 30 días</button>
    <button class="btn btn-ghost" @click="rango(90)">Últimos 90 días</button>
  </div>

  <div v-if="cargando" class="doc-empty">Calculando…</div>
  <div v-else-if="error" class="doc-empty">{{ error }}</div>
  <template v-else-if="datos">
    <div class="rd-tarjetas">
      <div class="rd-tarjeta"><div class="rd-n">{{ datos.totales.total || 0 }}</div><div class="rd-t">Citas en el período</div></div>
      <div class="rd-tarjeta"><div class="rd-n rd-verde">{{ datos.totales.atendidas || 0 }}</div><div class="rd-t">Atendidas</div></div>
      <div class="rd-tarjeta">
        <div class="rd-n" :style="{ color: colorSemaforo(pct(datos.totales.no_vinieron || 0, datos.totales.total || 0), 20, 10) }">
          {{ pct(datos.totales.no_vinieron || 0, datos.totales.total || 0) ?? '—' }}<template v-if="pct(datos.totales.no_vinieron || 0, datos.totales.total || 0) !== null">%</template>
        </div>
        <div class="rd-t">No vinieron</div>
        <div class="rd-s">{{ datos.totales.no_vinieron || 0 }} pacientes</div>
      </div>
      <div class="rd-tarjeta"><div class="rd-n rd-rojo">{{ datos.totales.anuladas || 0 }}</div><div class="rd-t">Anuladas</div></div>
      <div class="rd-tarjeta"><div class="rd-n rd-ambar">{{ datos.totales.sobrecupos || 0 }}</div><div class="rd-t">Sobrecupos</div></div>
      <div class="rd-tarjeta">
        <div class="rd-n" :style="{ color: colorSemaforo(datos.totales.espera_prom, 30, 15) }">{{ datos.totales.espera_prom != null ? datos.totales.espera_prom + ' min' : '—' }}</div>
        <div class="rd-t">Espera promedio</div>
      </div>
    </div>

    <div class="card">
      <div class="card-c u-p-0 u-scroll-x">
        <table class="audit-table rd-tabla">
          <thead>
            <tr>
              <th>Profesional</th>
              <th>Ocupación</th>
              <th>Citas</th>
              <th>Atendidas</th>
              <th>No vinieron</th>
              <th>Anuladas</th>
              <th>Sobrecupos</th>
              <th>Espera</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in datos.profesionales" :key="p.nombre">
              <td>
                <b>{{ p.nombre }}</b>
                <div v-if="p.horas_disponibles > 0" class="u-fs-11 u-suave">{{ p.horas_agendadas }} de {{ p.horas_disponibles }} horas</div>
                <div v-else class="rd-sinhor">Sin horario cargado</div>
              </td>
              <td class="rd-min130">
                <div v-if="p.ocupacion !== null" class="rd-barra">
                  <div class="rd-track"><div :style="{ width: Math.min(100, p.ocupacion) + '%', background: colorOcupacion(p.ocupacion) }"></div></div>
                  <b>{{ p.ocupacion }}%</b>
                </div>
                <span v-else class="u-tenue">—</span>
              </td>
              <td class="u-centro">{{ p.total }}</td>
              <td class="u-centro rd-verde">
                <b>{{ p.atendidas }}</b>
              </td>
              <td class="rd-min120">
                <div v-if="p.total" class="rd-barra">
                  <div class="rd-track"><div :style="{ width: Math.min(100, p.inasistencia) + '%', background: colorSemaforo(p.inasistencia, 20, 10) }"></div></div>
                  <b>{{ p.inasistencia }}%</b>
                </div>
                <span v-else class="u-tenue">—</span>
              </td>
              <td class="u-centro">{{ p.anuladas || 0 }}</td>
              <td class="u-centro">
                <b v-if="p.sobrecupos">{{ p.sobrecupos }}</b
                ><template v-else>—</template>
              </td>
              <td class="u-centro">
                <template v-if="p.espera_prom != null">
                  <b :style="{ color: colorSemaforo(p.espera_prom, 30, 15) }">{{ p.espera_prom }} min</b>
                  <div v-if="p.espera_max" class="u-fs-11 u-tenue">máx {{ p.espera_max }}</div>
                </template>
                <span v-else class="u-tenue">—</span>
              </td>
            </tr>
            <tr v-if="!datos.profesionales.length">
              <td colspan="8" class="rd-vacio">No hay datos en ese período.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="datos.motivos_anulacion.length" class="card rd-mt16">
      <div class="card-c">
        <b class="u-display">Por qué se anularon</b>
        <div class="u-mt-10">
          <div v-for="m in datos.motivos_anulacion" :key="m.motivo" class="rd-motivo">
            <div class="u-flex-1">{{ m.motivo }}</div>
            <b>{{ m.veces }}</b>
          </div>
        </div>
        <div class="u-fs-12 u-suave u-mt-10">Si "Sin motivo indicado" es alto, vale la pena insistirle a recepción: el motivo es obligatorio, pero se puede escribir cualquier cosa.</div>
      </div>
    </div>
  </template>
</template>

<style scoped>
.rd-tarjeta {
  flex: 1;
  min-width: 130px;
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 12px 14px;
  background: var(--surface);
}
.rd-n {
  font-size: 26px;
  font-weight: 700;
  line-height: 1;
}
.rd-t {
  font-size: 12px;
  color: var(--ink-soft);
  margin-top: 4px;
}
.rd-s {
  font-size: 11px;
  color: var(--ink-faint);
  margin-top: 2px;
}
.rd-barra {
  display: flex;
  align-items: center;
  gap: 7px;
}
.rd-barra b {
  font-size: 12.5px;
  min-width: 34px;
  text-align: right;
}
.rd-track {
  flex: 1;
  min-width: 52px;
  height: 7px;
  background: var(--border);
  border-radius: 4px;
  overflow: hidden;
}
.rd-track > div {
  height: 100%;
}
.rd-filtros{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;margin-bottom:16px}
.rd-tarjetas{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:18px}
.rd-verde{color:#0f4d3d}
.rd-rojo{color:#b0413e}
.rd-ambar{color:#8a5300}
.rd-tabla{min-width:940px}
.rd-sinhor{font-size:11px;color:#b26a00}
.rd-min130{min-width:130px}
.rd-min120{min-width:120px}
/* padding sin !important a propósito: `.audit-table td{padding:… !important}` de style.css ya le ganaba al style en línea */
.rd-vacio{text-align:center;padding:24px;color:var(--ink-soft)}
.rd-mt16{margin-top:16px}
.rd-motivo{display:flex;gap:10px;padding:6px 0;border-bottom:1px solid var(--border)}
</style>
