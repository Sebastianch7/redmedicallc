<script setup lang="ts">
/**
 * Una publicación del feed — igual a `pintarNovedades()` de
 * portal.html:1989-2026. El "Ver más" (portal.html:2016) manipulaba el DOM
 * directamente (`classList.add('todo')` + `this.remove()`); acá es un
 * estado local reactivo con el mismo efecto visual.
 */
import { computed, ref } from 'vue'
import { cuandoRelativo } from '@redmedica/date-utils'
import Icon from '../../../core/Icon.vue'
import { iniciales } from '../../../core/iniciales'
import { usePerfilMedico } from '../../../core/perfilMedico'
import type { Novedad } from '../composables/useNovedades'

const props = defineProps<{ n: Novedad }>()
const emit = defineEmits<{ verImagen: [url: string] }>()

const { abrir: abrirPerfilMedico } = usePerfilMedico()

const esPromo = computed(() => props.n.tipo === 'promocion')
const expandido = ref(false)

/** Igual a `verPerfilMedico(medico_id)` desde la cabecera de la publicación (portal.html): abre el perfil completo del médico (`PerfilMedicoOverlay`). */
function verPerfil(): void {
  if (props.n.medico_id) void abrirPerfilMedico(props.n.medico_id)
}
</script>

<template>
  <article class="nov" :class="{ 'nov-promo': esPromo }">
    <div v-if="esPromo" class="promo-cab"><Icon name="promo" :size="14" /> Promocionado</div>
    <header class="nov-cab" :style="n.medico_id ? { cursor: 'pointer' } : {}" @click="verPerfil">
      <div class="av-med novedad-av">
        <img v-if="n.foto" :src="n.foto" alt="" loading="lazy" />
        <Icon v-else-if="n.autor_tipo === 'redmedica'" name="clinica" :size="22" />
        <template v-else>{{ iniciales(n.autor) }}</template>
      </div>
      <div class="crece">
        <div class="nov-autor">
          {{ n.autor }}
          <span v-if="n.verificado" class="v-mini" title="Registro verificable"><Icon name="verificado" :size="14" /></span>
        </div>
        <div class="nov-sub">{{ n.autor_sub || '' }}</div>
        <div class="nov-cuando">{{ cuandoRelativo(n.cuando) }}</div>
      </div>
    </header>
    <h3 v-if="n.titulo" class="nov-tit">{{ n.titulo }}</h3>
    <div class="nov-texto" :class="{ todo: expandido }">{{ n.texto }}</div>
    <button v-if="n.texto.length > 260 && !expandido" class="nov-mas" @click="expandido = true">Ver más</button>
    <!-- Fotos de borde a borde, como en una red social; con varias, en grilla. Tocar una la abre grande. -->
    <div v-if="(n.media || []).length" class="nov-media" :class="'nov-media-' + Math.min((n.media || []).length, 4)">
      <template v-for="(m, i) in (n.media || []).slice(0, 4)" :key="i">
        <video v-if="m.tipo === 'video'" :src="m.url" controls playsinline preload="metadata" :poster="m.miniatura"></video>
        <button v-else type="button" class="nov-foto" :aria-label="'Ver la foto ' + (i + 1) + ' más grande'" @click="emit('verImagen', m.url)">
          <img :src="m.url" alt="" loading="lazy" />
          <span v-if="i === 3 && (n.media || []).length > 4" class="nov-mas-fotos">+{{ (n.media || []).length - 4 }}</span>
        </button>
      </template>
    </div>
    <button v-if="n.medico_id" class="nov-pie" @click="verPerfil">Ver perfil y horarios ›</button>
  </article>
</template>

<style scoped>
.novedad-av{width:44px;height:44px;flex:0 0 44px;font-size:.85rem}
</style>
