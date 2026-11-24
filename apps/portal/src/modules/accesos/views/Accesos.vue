<script setup lang="ts">
/**
 * Igual a `vistaAccesosBase()`/`cargarAccesos()` de portal.html:1642-1699.
 *
 * **Bug encontrado en el original, corregido acá (mismo patrón que en los
 * módulos anteriores):** el estado vacío arma el ícono en un string de
 * comillas simples sin interpolar — corregido para mostrar el ícono real.
 */
import { onMounted } from 'vue'
import { fecha } from '@redmedica/date-utils'
import Icon from '../../../core/Icon.vue'
import { ir } from '../../../core/estado'
import { useMisAccesos, iconoAcceso } from '../composables/useMisAccesos'

const { cargando, error, total, dias, personas, porDia, dias_ordenados, cargar } = useMisAccesos()

onMounted(() => cargar())
</script>

<template>
  <button class="btn btn-fant btn-sm mb-85" @click="ir('permisos')">‹ Volver</button>
  <div class="aviso info">
    Cada vez que alguien abre tu historia, te emite una receta o escribe en tu ficha, queda registrado. Acá está ese
    registro, y no se puede borrar.<br />
    Si ves algo que no reconocés, preguntale a la clínica. Tenés derecho a una explicación.
  </div>

  <div v-if="cargando" class="cargando">Cargando el registro…</div>
  <div v-else-if="error" class="aviso err">{{ error }}</div>
  <div v-else-if="!Object.keys(porDia).length" class="vacio">
    <span class="ic"><Icon name="ojo" :size="30" /></span>Todavía nadie accedió a tu información en este período.
  </div>
  <template v-else>
    <div class="card">
      <h3><Icon name="agenda" :size="18" className="sm" /> Resumen</h3>
      <div class="item">
        <p><b>{{ total }}</b> registros en los últimos {{ dias }} días, de <b>{{ personas }}</b> persona(s) distinta(s).</p>
      </div>
      <div class="accesos-rango">
        <button class="btn btn-fant btn-sm" @click="cargar(30)">Últimos 30 días</button>
        <button class="btn btn-fant btn-sm" @click="cargar(180)">6 meses</button>
        <button class="btn btn-fant btn-sm" @click="cargar(730)">2 años</button>
      </div>
    </div>

    <div v-for="d in dias_ordenados" :key="d" class="card">
      <h3>{{ fecha(d + 'T12:00:00') }} <span class="n">{{ porDia[d].length }}</span></h3>
      <div v-for="(a, i) in porDia[d]" :key="i" class="item">
        <div class="cab">
          <strong><Icon :name="iconoAcceso(a.que)" :size="17" /> {{ a.que }}</strong>
          <span class="fecha">{{ (a.cuando || '').slice(11, 16) }}</span>
        </div>
        <p>
          {{ a.quien }}{{ a.rol ? ' · ' + a.rol : '' }}<br />
          <span class="accesos-clinica">{{ a.clinica }}{{ a.ciudad ? ' · ' + a.ciudad : '' }}</span>
        </p>
        <p v-if="a.detalle" class="accesos-detalle">{{ a.detalle }}</p>
      </div>
    </div>
  </template>
</template>

<style scoped>
.accesos-rango{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.7rem}
.accesos-clinica{opacity:.8}
.accesos-detalle{opacity:.75}
</style>
