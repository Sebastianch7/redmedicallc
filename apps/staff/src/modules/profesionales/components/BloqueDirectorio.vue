<script setup lang="ts">
/**
 * Igual a `cargarEstadoDirectorio()` (index.html:4251-4282) y
 * `cargarMetricasDirectorio()` (index.html:4287-4321): por qué el
 * profesional sale o no destacado en el directorio, y qué le dio en los
 * últimos 30 días.
 */
import { computed, onMounted, ref } from 'vue'
import * as api from '../api'
import type { EstadoDestacado, MetricasDirectorioProfesional } from '../types'

const props = defineProps<{ profId: string }>()

const estado = ref<EstadoDestacado | null>(null)
const metricas = ref<MetricasDirectorioProfesional | null>(null)
const cargando = ref(true)

onMounted(async () => {
  const [e, m] = await Promise.all([api.cargarEstadoDirectorio(props.profId), api.cargarMetricasDirectorio(props.profId)])
  estado.value = e
  metricas.value = m
  cargando.value = false
})

const mostrarMetricas = computed(() => {
  const m = metricas.value
  if (!m) return false
  const nada = !m.apareciste_en_busquedas && !m.miraron_tu_perfil && !m.saliste_en_la_portada && !m.citas_conseguidas
  return !(nada && !m.plan_vigente)
})
</script>

<template>
  <div>
    <div id="pe-directorio">
      <div v-if="cargando" class="u-fs-13 u-suave">Consultando…</div>
      <div v-else-if="!estado || !estado.ok" class="note note-info u-fs-125 u-m-0">
        {{ estado?.error || 'No se pudo consultar el estado del directorio.' }}
      </div>
      <div v-else-if="estado.califica" class="note note-ok u-m-0">
        <b>Cumple para aparecer destacado.</b><br />
        <span class="u-fs-125"
          >Entra al tope cuando queda entre los {{ estado.lugares_por_busqueda }} mejores puntuados de la búsqueda. Hoy estaría en el
          puesto {{ estado.puesto_estimado }} de su especialidad.</span
        >
      </div>
      <div v-else class="note note-warn u-m-0">
        <b>Todavía no aparece destacado.</b>
        <div class="u-fs-125 u-mt-3">{{ estado.nota || '' }}</div>
        <ul class="dir-faltas">
          <li v-for="(f, i) in estado.falta || []" :key="i">{{ f }}</li>
        </ul>
        <div class="dir-aclara">
          Son como máximo {{ estado.lugares_por_busqueda }} lugares destacados por búsqueda, y se reparten por puntuación entre los que
          cumplen.
        </div>
      </div>
    </div>

    <div v-if="!cargando && metricas && mostrarMetricas" class="dir-metricas">
      <div class="u-fs-12 u-suave u-mb-10">
        Últimos 30 días en el directorio<template v-if="metricas.plan_vigente">
          · <b class="u-primario">membresía al día hasta {{ metricas.plan_hasta || '' }}</b></template
        ><template v-else> · sin membresía</template>
      </div>
      <div class="u-flex u-gap-8 u-wrap">
        <div class="dir-met-item">
          <div class="dir-met-num">
            {{ metricas.apareciste_en_busquedas || 0 }}
          </div>
          <div class="dir-met-etq">apareció en búsquedas</div>
        </div>
        <div v-if="metricas.plan_vigente" class="dir-met-item">
          <div class="dir-met-num">
            {{ metricas.saliste_en_la_portada || 0 }}
          </div>
          <div class="dir-met-etq">salió en la portada</div>
        </div>
        <div class="dir-met-item">
          <div class="dir-met-num">
            {{ metricas.miraron_tu_perfil || 0 }}
          </div>
          <div class="dir-met-etq">abrieron su perfil</div>
        </div>
        <div class="dir-met-item">
          <div class="dir-met-num">
            {{ metricas.citas_conseguidas || 0 }}
          </div>
          <div class="dir-met-etq">citas de la red</div>
        </div>
      </div>
      <div v-if="metricas.plan_vigente && !metricas.saliste_en_la_portada" class="dir-met-aviso">
        Paga la membresía pero todavía no salió en la portada: revisá arriba qué le falta al perfil. El lugar no se ocupa solo con pagar.
      </div>
    </div>
  </div>
</template>

<style scoped>
.dir-faltas{margin:9px 0 0 18px;padding:0;font-size:12.5px;line-height:1.7}
.dir-aclara{font-size:12px;color:var(--ink-soft);margin-top:9px}
.dir-metricas{border:1px solid var(--border);border-radius:var(--radius-sm);padding:13px;margin-top:10px}
.dir-met-item{text-align:center;flex:1 1 88px}
.dir-met-num{font-family:var(--font-display);font-size:22px;color:var(--primary);line-height:1.1}
.dir-met-etq{font-size:11.5px;color:var(--ink-soft);line-height:1.3}
.dir-met-aviso{font-size:11.5px;color:#8a5f0b;margin-top:9px}
</style>
