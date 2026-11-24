<script lang="ts">
/**
 * Logo de marca con nombre (02-logotipo.md), para los lugares donde antes se
 * escribía "RedMédica" como texto al lado del ícono:
 *
 * - `horizontal` → logo secundario sin eslogan (símbolo + nombre en línea).
 *   Mínimo de marca: 180px de ancho → `alto` ≥ 33.
 * - `horizontal-eslogan` → logo secundario con "Conectamos tu salud".
 * - `principal` → logo principal (vertical, con eslogan). Mínimo 160px de ancho → `alto` ≥ 93.
 *
 * `compacto` (px de ancho de pantalla): por debajo, se muestra solo el ícono a la
 * misma altura — el manual pide usar el ícono cuando el logo no entra a su tamaño mínimo.
 *
 * Usa las copias de `assets/brand/logo/recortado/` (viewBox ajustado al dibujo; los
 * originales vienen en un cuadrado de 1080 con mucho aire). Rutas literales: Vite
 * solo emite assets de `new URL('...', import.meta.url)` con string literal.
 *
 * No es decorativo: reemplaza al texto "RedMédica", así que lleva `alt`.
 */
const logos = {
  horizontal: {
    color: new URL('../../assets/brand/logo/recortado/logo-secundario-sin-slogan-color.svg', import.meta.url).href,
    blanco: new URL('../../assets/brand/logo/recortado/logo-secundario-sin-slogan-blanco.svg', import.meta.url).href,
  },
  'horizontal-eslogan': {
    color: new URL('../../assets/brand/logo/recortado/logo-secundario-con-slogan-color.svg', import.meta.url).href,
    blanco: new URL('../../assets/brand/logo/recortado/logo-secundario-con-slogan-blanco.svg', import.meta.url).href,
  },
  principal: {
    color: new URL('../../assets/brand/logo/recortado/logo-principal-color.svg', import.meta.url).href,
    blanco: new URL('../../assets/brand/logo/recortado/logo-principal-blanco.svg', import.meta.url).href,
  },
} as const

const iconos = {
  color: new URL('../../assets/brand/logo/recortado/icono-color.svg', import.meta.url).href,
  blanco: new URL('../../assets/brand/logo/recortado/icono-clara.svg', import.meta.url).href,
} as const
</script>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    variante?: keyof typeof logos
    tono?: 'color' | 'blanco'
    alto?: number
    compacto?: number
    alt?: string
  }>(),
  { variante: 'horizontal', tono: 'color', alto: 33, compacto: undefined, alt: 'RedMédica' }
)
</script>

<template>
  <picture class="brand-logo" style="display: inline-flex; line-height: 0">
    <source v-if="props.compacto" :media="`(max-width: ${props.compacto}px)`" :srcset="iconos[props.tono]" />
    <img :src="logos[props.variante][props.tono]" :alt="props.alt" :style="{ height: props.alto + 'px', width: 'auto' }" />
  </picture>
</template>
