<script setup lang="ts">
/**
 * Vista solo-lectura de antecedentes y visitas — igual a `vistaFicha()` de
 * portal.html:1713-1737. Usa `E.datos` (`portal_bundle`), ya cargado por
 * `core/useFicha.ts` — este módulo no agrega ningún RPC propio.
 *
 * **Bug encontrado en el original, corregido acá:** el estado vacío de
 * antecedentes/visitas arma el ícono con `'...${ico("historia",30)}...'`
 * dentro de un string con comillas simples (no backticks) — el
 * `${...}` nunca se interpola, así que en el original se ve literalmente
 * el texto `${ico("historia",30)}` en vez del ícono. No es una regla de
 * negocio ni una decisión documentada, es un typo de comillas — se
 * reproduce el ícono real en su lugar.
 */
import { computed } from 'vue'
import { fecha } from '@redmedica/date-utils'
import Icon from '../../../core/Icon.vue'
import { ir, useEstadoPortal } from '../../../core/estado'

const { datos } = useEstadoPortal()

const d = computed(() => datos.value!)
</script>

<template>
  <button class="btn btn-fant btn-sm mb-85" @click="ir('inicio')">‹ Volver</button>

  <div v-if="!d.historial_completo" class="aviso info">Estás viendo tu información del último año.</div>

  <!-- Desde 1024px, antecedentes y visitas lado a lado. -->
  <div class="dos-col">
    <div class="col">
      <div class="sec-tit">Antecedentes</div>
      <div class="card">
        <h3><Icon name="receta" :size="18" className="sm" /> Registrados <span class="n">{{ d.antecedentes.length }}</span></h3>
        <template v-if="d.antecedentes.length">
          <div v-for="(a, i) in d.antecedentes" :key="i" class="item">
            <div class="cab"><span class="et2">{{ a.tipo }}</span><strong>{{ a.titulo || '' }}</strong></div>
            <p>{{ a.observaciones || '' }}</p>
          </div>
        </template>
        <div v-else class="vacio"><span class="ic"><Icon name="historia" :size="30" /></span>Sin antecedentes registrados.</div>
    </div>
    </div>
    <div class="col">
      <div class="sec-tit">Mis visitas</div>
      <div class="card">
        <h3><Icon name="red" :size="18" className="sm" /> Consultas <span class="n">{{ d.visitas.length }}</span></h3>
        <template v-if="d.visitas.length">
          <div v-for="(v, i) in d.visitas" :key="i" class="item">
            <div class="cab">
              <strong>{{ v.medico || 'Profesional' }}</strong>
              <span class="et2">{{ v.especialidad || '' }}</span>
              <span class="fecha"><Icon name="agenda" :size="12" /> {{ fecha(v.fecha) }}</span>
            </div>
            <p><b>Motivo:</b> {{ v.motivo || '—' }}</p>
            <p><b>Diagnóstico:</b> {{ v.diagnostico || '—' }}</p>
            <p v-if="v.indicaciones"><b>Indicaciones:</b> {{ v.indicaciones }}</p>
          </div>
        </template>
        <div v-else class="vacio"><span class="ic"><Icon name="red" :size="30" /></span>Sin visitas en este período.</div>
    </div>
    </div>
  </div>
</template>
