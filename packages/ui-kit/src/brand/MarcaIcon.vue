<script lang="ts">
/**
 * Ícono del set de marca (06-iconografia-ilustracion.md, `assets/brand/icons/`)
 * por nombre `categoria/archivo`. Mismo criterio que `EspecialidadIcon.vue`:
 *
 * - Son formas rellenas de un solo azul fijo (`<img>`, no `currentColor`), así
 *   que van donde el ícono no cambia de color con el estado: tiles/encabezados
 *   sobre fondo claro. Sobre fondo azul se invierten a blanco con
 *   `filter:brightness(0) invert(1)` desde el CSS de la app. No sirven para
 *   la nav inferior ni para botones (activo/inactivo/hover) — ahí sigue el sprite.
 * - Rutas literales, una por una: Vite solo emite el asset de un
 *   `new URL('...', import.meta.url)` con string literal (ver el fix de
 *   `EspecialidadIcon.vue`).
 * - Solo están los íconos que se usan: cada SVG queda incrustado en el JS de
 *   cada app que importe este componente. Para usar uno nuevo, agregarlo acá.
 */
const iconos = {
  'salud-y-atencion/clinica': new URL('../../assets/brand/icons/salud-y-atencion/clinica.svg', import.meta.url).href,
  'plataforma-y-experiencia/seguridad': new URL('../../assets/brand/icons/plataforma-y-experiencia/seguridad.svg', import.meta.url).href,
  'plataforma-y-experiencia/descarga': new URL('../../assets/brand/icons/plataforma-y-experiencia/descarga.svg', import.meta.url).href,
  'gestion-clinica/resultados': new URL('../../assets/brand/icons/gestion-clinica/resultados.svg', import.meta.url).href,
  'gestion-clinica/recipe': new URL('../../assets/brand/icons/gestion-clinica/recipe.svg', import.meta.url).href,
  'gestion-clinica/historia-clinica': new URL('../../assets/brand/icons/gestion-clinica/historia-clinica.svg', import.meta.url).href,
  'red-y-conexion/chat': new URL('../../assets/brand/icons/red-y-conexion/chat.svg', import.meta.url).href,
  'red-y-conexion/buscar-medico': new URL('../../assets/brand/icons/red-y-conexion/buscar-medico.svg', import.meta.url).href,
  'red-y-conexion/videollamada': new URL('../../assets/brand/icons/red-y-conexion/videollamada.svg', import.meta.url).href,
  'red-y-conexion/telemedicina': new URL('../../assets/brand/icons/red-y-conexion/telemedicina.svg', import.meta.url).href,
  'red-y-conexion/ubicacion': new URL('../../assets/brand/icons/red-y-conexion/ubicacion.svg', import.meta.url).href,
  'estados-del-sistema/pendiente': new URL('../../assets/brand/icons/estados-del-sistema/pendiente.svg', import.meta.url).href,
} as const

export type MarcaIconName = keyof typeof iconos
</script>

<script setup lang="ts">
const props = withDefaults(defineProps<{ name: MarcaIconName; size?: number }>(), { size: 24 })
</script>

<template>
  <img :src="iconos[props.name]" :width="props.size" :height="props.size" alt="" aria-hidden="true" />
</template>
