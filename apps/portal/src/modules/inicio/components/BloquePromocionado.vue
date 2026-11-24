<script setup lang="ts">
/**
 * Espacio promocionado: va acá adentro y no en una barra aparte porque en
 * el teléfono no hay columna lateral. Igual a `bloquePromocionado()` de
 * portal.html:1167-1192.
 */
import { computed } from 'vue'
import Icon from '../../../core/Icon.vue'
import EstrellasDe from '../../../components/EstrellasDe.vue'
import { useEstadoPortal } from '../../../core/estado'
import { usePerfilMedico } from '../../../core/perfilMedico'
import { iniciales } from '../../../core/iniciales'

const { promo } = useEstadoPortal()
const { abrir: abrirPerfil } = usePerfilMedico()

const p = computed(() => promo.value[0])

function abrir(): void {
  if (p.value) abrirPerfil(p.value.id)
}
</script>

<template>
  <div v-if="p" class="promo-card" @click="abrir">
    <div class="promo-cab"><Icon name="promo" :size="14" /> Promocionado</div>
    <div class="promo-med">
      <div class="av-med promo-av">
        <img v-if="p.foto" :src="p.foto" alt="" />
        <template v-else>{{ iniciales(p.nombre) }}</template>
      </div>
      <div class="crece">
        <div class="promo-nombre">{{ p.nombre }}</div>
        <div class="promo-esp">{{ p.especialidad || '' }}</div>
        <div v-if="p.puntaje" class="fs-80 t-oro mt-15">
          <EstrellasDe :puntaje="p.puntaje" /> <span class="t-tenue">({{ p.opiniones }})</span>
        </div>
      </div>
      <div v-if="p.precio" class="fijo fw7 fs-88">{{ p.moneda || 'USD' }} {{ p.precio }}</div>
    </div>
    <p v-if="p.bio" class="promo-bio">{{ p.bio }}</p>
    <div class="promo-pie">Ver perfil y horarios ›</div>
  </div>
</template>

<style scoped>
.promo-av{width:52px;height:52px;flex:0 0 52px;font-size:1rem}
.promo-nombre{font-weight:700;font-size:.95rem}
.promo-esp{color:var(--verde-2);font-size:.83rem;font-weight:600}
</style>
