<script setup lang="ts">
/**
 * Igual a `vistaTeleconsultasBase()`/`cargarTeleconsultas()` de
 * portal.html:2722-2782. El tope de 3 pendientes existía sin que el
 * paciente pudiera ver cuáles son — un límite que no se puede inspeccionar
 * se vive como un error del sistema.
 *
 * **Bug encontrado en el original, corregido acá (mismo patrón que en los
 * módulos anteriores):** el estado vacío arma el ícono en comillas simples
 * sin interpolar.
 */
import { onMounted } from 'vue'
import Icon from '../../../core/Icon.vue'
import { useTeleconsultas } from '../composables/useTeleconsultas'
import TarjetaTeleconsulta from '../components/TarjetaTeleconsulta.vue'

const { cargando, error, citas, usadas, tope, cargar, cancelar } = useTeleconsultas()

onMounted(cargar)
</script>

<template>
  <div v-if="cargando" class="cargando">Cargando…</div>
  <div v-else-if="error" class="aviso err">{{ error }}</div>
  <template v-else>
    <div class="aviso" :class="usadas >= tope ? 'warn' : 'info'">
      Tenés <b>{{ usadas }} de {{ tope }}</b> videollamadas pendientes.
      <template v-if="usadas >= tope"> Para agendar otra, cancelá alguna de las de abajo o esperá a que se atiendan.</template>
    </div>

    <div v-if="!citas.length" class="vacio"><span class="ic"><Icon name="video" :size="30" /></span>No tenés videollamadas agendadas.</div>
    <div v-else class="tele-lista">
      <TarjetaTeleconsulta v-for="c in citas" :key="c.cita_id" :cita="c" @cancelar="cancelar" />
    </div>
  </template>
</template>
