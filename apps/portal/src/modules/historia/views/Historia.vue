<script setup lang="ts">
/**
 * Igual a `vistaHistoriaBase()`/`cargarHistoria()` de portal.html:1375-1432.
 * Se agrupa por año para que se lea como una historia, no como una lista.
 *
 * **Bug encontrado en el original, corregido acá (mismo patrón que en
 * `ficha`/`resultados`/`recetas`):** los 2 estados vacíos de esta vista
 * arman el ícono con `'...${ico(...)}...'` en comillas simples — nunca se
 * interpola. Se corrigió para mostrar el ícono real.
 */
import { computed, onMounted } from 'vue'
import { fecha } from '@redmedica/date-utils'
import Icon from '../../../core/Icon.vue'
import { ir } from '../../../core/estado'
import { useHistoriaUnificada, H_ICONO, H_NOMBRE, ALCANCE, type EventoHistoria } from '../../../core/historia'
import { useDescarga } from '../../../core/useDescarga'

const { historia, cargando, error, cargar } = useHistoriaUnificada()
const { abrir: abrirDescarga } = useDescarga()

const alergias = computed(() => (historia.value?.alergias || []).filter((a): a is string => Boolean(a)))
const clinicas = computed(() => historia.value?.clinicas || [])
const pendientes = computed(() => historia.value?.pendientes || [])
const eventos = computed(() => historia.value?.eventos || [])

/** Agrupa por año — igual a portal.html:1394-1396. */
const porAnio = computed(() => {
  const grupos: Record<string, EventoHistoria[]> = {}
  for (const e of eventos.value) {
    const anio = (e.cuando || '').slice(0, 4) || '—'
    ;(grupos[anio] ||= []).push(e)
  }
  return grupos
})
const anios = computed(() => Object.keys(porAnio.value).sort().reverse())

onMounted(cargar)
</script>

<template>
  <button class="btn btn-fant btn-sm mb-85" @click="ir('inicio')">‹ Volver</button>
  <div class="aviso info">
    Acá ves <b>todo junto</b>, de todas las clínicas que autorizaste. Ojo: <b>las clínicas no ven esto</b>. Cada una
    sigue viendo solo lo suyo. Vos sos el único que puede juntar tu información.
  </div>

  <div v-if="cargando" class="cargando">Armando tu historia…</div>
  <div v-else-if="error" class="aviso err">{{ error }}</div>
  <template v-else-if="historia">
    <div v-if="alergias.length" class="aviso err"><b><Icon name="alerta" :size="17" /> Alergias registradas:</b> {{ alergias.join(' · ') }}</div>

    <div class="card">
      <h3>
        <Icon name="clinica" :size="18" className="sm" /> De dónde viene <span class="n">{{ clinicas.length }}</span>
        <button class="btn btn-fant btn-sm no-imp historia-der" @click="ir('permisos')">Permisos</button>
      </h3>
      <template v-if="clinicas.length">
        <div v-for="(c, i) in clinicas" :key="i" class="item">
          <div class="cab">
            <strong>{{ c.clinica }}</strong>
            <span class="et2" :class="c.historial_completo ? 'ok' : 'esp'">{{ c.historial_completo ? 'Historial completo' : 'Último año' }}</span>
            <span class="fecha">{{ c.ciudad || '' }}</span>
          </div>
          <p>Firmaste el {{ fecha(c.firmado) }} · {{ ALCANCE[c.alcance || ''] || c.alcance || '' }}</p>
        </div>
      </template>
      <div v-else class="vacio"><span class="ic"><Icon name="documento" :size="30" /></span>Todavía no firmaste con ninguna institución.</div>
    </div>

    <div v-if="pendientes.length" class="card">
      <h3>⏳ Falta firmar <span class="n">{{ pendientes.length }}</span></h3>
      <div class="aviso info historia-aviso">
        Cada clínica y cada médico necesita <b>su propia firma</b>. La que diste en otro lado no sirve acá. Pedila en
        el mostrador de cada institución.
      </div>
      <div v-for="(p, i) in pendientes" :key="i" class="item">
        <div class="cab"><strong>{{ p.clinica }}</strong><span class="fecha">{{ p.ciudad || '' }}</span></div>
        <p>{{ p.motivo }}</p>
      </div>
    </div>

    <div class="card">
      <h3>
        <Icon name="agenda" :size="18" className="sm" /> Línea de tiempo <span class="n">{{ eventos.length }}</span>
        <button class="btn btn-fant btn-sm no-imp historia-descargar" @click="abrirDescarga()">
          <Icon name="bajar" :size="18" className="sm" /> Elegir y descargar
        </button>
      </h3>
      <!-- La descarga de todo junto ya no existe: siempre se elige qué. -->
      <template v-if="eventos.length">
        <template v-for="anio in anios" :key="anio">
          <div class="sec-tit mt-100">{{ anio }}</div>
          <div v-for="(e, i) in porAnio[anio]" :key="i" class="item">
            <div class="cab">
              <strong><Icon :name="H_ICONO[e.tipo] || 'documento'" :size="17" /> {{ e.titulo || '' }}</strong>
              <span class="fecha"><Icon name="agenda" :size="12" /> {{ fecha(e.cuando) }}</span>
            </div>
            <p>
              <span class="et2">{{ H_NOMBRE[e.tipo] || e.tipo }}</span>
              {{ e.clinica }}{{ e.ciudad ? ' · ' + e.ciudad : '' }} · {{ e.quien || '' }}{{ e.especialidad ? ' (' + e.especialidad + ')' : '' }}
            </p>
            <p v-if="e.detalle">{{ e.detalle }}</p>
          </div>
        </template>
      </template>
      <div v-else class="vacio"><span class="ic"><Icon name="agenda" :size="30" /></span>Todavía no hay eventos en tu historia.</div>
    </div>
  </template>
</template>

<style scoped>
.historia-der{margin-left:auto}
.historia-aviso{margin:0 0 .7rem}
.historia-descargar{margin-left:auto;flex:none;white-space:nowrap}
</style>
