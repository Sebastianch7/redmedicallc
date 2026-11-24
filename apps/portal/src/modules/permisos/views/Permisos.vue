<script setup lang="ts">
/**
 * Igual a `vistaPermisosBase()`/`cargarPermisos()` de portal.html:1588-1637.
 * El estado de cada institución (sin acuerdo/falta firma/esperando/autorizado)
 * lo decide `resolverAccesoConsentimiento()` de `@redmedica/domain-consentimiento`
 * (ver `components/FilaPermiso.vue`) — riesgo alto, ver PLAN_MIGRACION.md §5:
 * un solo lugar de verdad, no se recalcula acá.
 *
 * **Bug encontrado en el original, corregido acá (mismo patrón que en los
 * módulos anteriores):** el estado vacío (`cargarPermisos()`, línea 1610)
 * arma el ícono en un string de comillas simples sin interpolar — corregido
 * para mostrar el ícono real.
 *
 * "Cómo cuida RedMédica mi información" reusa `verTerminos()` de
 * portal.html:822-836 — ahí el original reemplaza `$('pantalla').innerHTML`
 * directamente (no pasa por `ir()`/`E.seccion`) y fuerza el título de la
 * barra a mano; acá se resuelve con un estado local (`mostrandoTerminos`) en
 * vez de agregar una `Seccion` nueva solo para esta pantalla secundaria —
 * simplificación deliberada: el título de la barra superior se queda en
 * "Quién puede ver mi información" mientras se ven los términos, en vez de
 * cambiar también a "Cómo cuidamos tu información" como en el original.
 */
import { onMounted, ref } from 'vue'
import { fecha } from '@redmedica/date-utils'
import { terminosAHtml } from '../../../core/textoATexto'
import Icon from '../../../core/Icon.vue'
import { ir } from '../../../core/estado'
import { useArranque, type Terminos } from '../../../core/useArranque'
import { useMisPermisos } from '../composables/useMisPermisos'
import FilaPermiso from '../components/FilaPermiso.vue'

const { cargando, error, permisos, cargar, retirar } = useMisPermisos()
const { obtenerTerminos } = useArranque()

const terminosVistos = ref<Terminos | null>(null)

async function abrirTerminos(): Promise<void> {
  const t = await obtenerTerminos()
  if (!t || !t.version) {
    window.alert('No hay términos cargados.')
    return
  }
  terminosVistos.value = t
}

onMounted(cargar)
</script>

<template>
  <template v-if="terminosVistos">
    <button class="btn btn-fant btn-sm mb-85" @click="terminosVistos = null">‹ Volver</button>
    <div class="card">
      <h3>{{ terminosVistos.titulo }}</h3>
      <div class="fs-90 t-gris" v-html="terminosAHtml(terminosVistos.contenido)"></div>
      <div class="aviso ok mt-100">
        Aceptaste esta versión ({{ terminosVistos.version }}) el {{ fecha(terminosVistos.aceptado_at) }}.
      </div>
    </div>
  </template>

  <template v-else>
    <button class="btn btn-fant btn-sm mb-85" @click="ir('inicio')">‹ Volver</button>
    <div class="aviso info">
      <b>Una firma por institución.</b> Cada clínica y cada médico necesita que firmes con ellos. Lo que firmaste en
      un lado no habilita al otro, y podés retirar el permiso de uno sin afectar al resto.
    </div>

    <div v-if="cargando" class="cargando">Cargando tus permisos…</div>
    <div v-else-if="error" class="aviso err">{{ error }}</div>
    <div v-else-if="!permisos.length" class="vacio">
      <span class="ic"><Icon name="clinica" :size="30" /></span>Todavía no estás vinculado a ninguna institución.
    </div>
    <template v-else>
      <FilaPermiso v-for="p in permisos" :key="p.link" :p="p" @retirar="retirar" />
    </template>

    <button class="btn btn-full btn-sm mt-100" @click="ir('accesos')">
      <Icon name="escudo" :size="18" className="sm" /> Quién vio mi información
    </button>
    <button class="btn btn-full btn-sm mt-50" @click="abrirTerminos">
      <Icon name="escudo" :size="18" className="sm" /> Cómo cuida RedMédica mi información
    </button>
  </template>
</template>
