<script setup lang="ts">
/**
 * El Feed: lo que publican los médicos, como en una red social. Igual a
 * `vistaNovedadesBase()`/`pintarNovedades()` de portal.html:1959-2031, más:
 * filtro "Mis médicos | Toda la red", carga automática al bajar, aviso de
 * publicaciones nuevas y fotos que se abren en grande.
 */
import { onMounted, onUnmounted, ref, watch } from 'vue'
import Icon from '../../../core/Icon.vue'
import { useNovedades } from '../composables/useNovedades'
import TarjetaNovedad from '../components/TarjetaNovedad.vue'

const { filtro, items, hayMas, cargando, error, hayNuevas, cargar, cambiarFiltro, revisarNuevas, verNuevas } = useNovedades()

/** Al llegar cerca del final se piden 10 más; el botón queda por si el navegador no avisa. */
const fin = ref<HTMLElement | null>(null)
let observador: IntersectionObserver | null = null
let revisar: ReturnType<typeof setInterval> | undefined

/** Foto en pantalla completa. */
const imagen = ref<string | null>(null)
function cerrarImagen(): void {
  imagen.value = null
}
function onTecla(e: KeyboardEvent): void {
  if (e.key === 'Escape') cerrarImagen()
}

async function onVerNuevas(): Promise<void> {
  window.scrollTo({ top: 0, behavior: 'smooth' })
  await verNuevas()
}

onMounted(() => {
  void cargar(true)
  if ('IntersectionObserver' in window) {
    observador = new IntersectionObserver((e) => {
      if (e.some((x) => x.isIntersecting) && hayMas.value && !cargando.value && items.value.length) void cargar()
    }, { rootMargin: '400px 0px' })
  }
  revisar = setInterval(() => void revisarNuevas(), 60_000)
  document.addEventListener('keydown', onTecla)
})
watch(fin, (el, antes) => {
  if (antes) observador?.unobserve(antes)
  if (el) observador?.observe(el)
})
onUnmounted(() => {
  observador?.disconnect()
  clearInterval(revisar)
  document.removeEventListener('keydown', onTecla)
})
</script>

<template>
  <div class="tabs2" role="tablist" aria-label="Qué publicaciones ver">
    <button role="tab" :aria-selected="filtro === 'mios'" :class="{ on: filtro === 'mios' }" @click="cambiarFiltro('mios')">Mis médicos</button>
    <button role="tab" :aria-selected="filtro === 'todas'" :class="{ on: filtro === 'todas' }" @click="cambiarFiltro('todas')">Toda la red</button>
  </div>

  <Transition name="feed-nuevas">
    <button v-if="hayNuevas" class="feed-nuevas" @click="onVerNuevas">↑ Hay publicaciones nuevas</button>
  </Transition>

  <div v-if="error" class="aviso err">{{ error }}</div>
  <template v-else-if="!items.length && !cargando">
    <div v-if="filtro === 'mios'" class="vacio">
      <span class="ic"><Icon name="promo" :size="30" /></span>Los médicos que te atendieron todavía no publicaron nada.
      <button class="btn btn-fant btn-sm mt-70" @click="cambiarFiltro('todas')">Ver lo de toda la red</button>
    </div>
    <div v-else class="vacio"><span class="ic"><Icon name="promo" :size="30" /></span>Todavía no hay publicaciones.</div>
  </template>
  <template v-else>
    <TarjetaNovedad v-for="n in items" :key="n.id" :n="n" @ver-imagen="imagen = $event" />
    <div ref="fin"></div>
    <div v-if="cargando" class="cargando">Cargando…</div>
    <button v-else-if="hayMas" class="btn btn-fant btn-full" @click="cargar()">Ver más publicaciones</button>
    <p v-else class="novedades-fin">Estás al día.</p>
  </template>

  <p class="feed-nota">Escriben médicos de la red. <b>No reemplaza una consulta</b>: si algo te preocupa, consultá con tu médico.</p>

  <Teleport to="body">
    <Transition name="feed-foto">
      <div v-if="imagen" class="feed-foto" role="dialog" aria-label="Foto" @click="cerrarImagen">
        <img :src="imagen" alt="" />
        <button class="feed-foto-cerrar" aria-label="Cerrar" @click.stop="cerrarImagen"><Icon name="cerrar" :size="22" /></button>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.novedades-fin{font-size:.75rem;color:var(--gris-2);text-align:center;margin:.8rem 0}
</style>
