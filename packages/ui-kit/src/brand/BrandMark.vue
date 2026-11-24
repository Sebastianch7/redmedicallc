<script setup lang="ts">
/**
 * Ícono oficial de marca (el símbolo "M" de dos figuras conectadas, ver
 * 02-logotipo.md) — reemplaza los SVG de cruz+pulso dibujados a mano que
 * traían `apps/staff` y `apps/portal` desde el scaffold inicial (nunca
 * fueron el logo real, solo un ícono médico genérico de relleno).
 *
 * `variant="color"` (degradado azul→turquesa, uso preferente — fondos
 * blancos o `--bg`) vs `variant="blanco"` (una tinta blanca — fondos de
 * color corporativo, ver 02-logotipo.md "Aplicación sobre fondos
 * corporativos").
 *
 * Resuelto con `new URL(..., import.meta.url)` (patrón nativo de Vite) en
 * vez de `import x from '*.svg'` — un `import` típico obliga a cada paquete
 * que consume este barrel (`@redmedica/ui-kit`) a tener una declaración
 * ambiente de módulo para `*.svg` en su propio `tsconfig`, y varios
 * (`data-access`, etc.) no la tienen ni deberían necesitarla solo por
 * importar `useNotify` del mismo barrel.
 */
// Copias recortadas (ver assets/brand/logo/recortado/README.md): el original es un cuadrado
// de 1080 donde la "M" ocupa el 43% — a size=30 se dibujaba de ~13px.
const iconoColor = new URL('../../assets/brand/logo/recortado/icono-color.svg', import.meta.url).href
const iconoBlanco = new URL('../../assets/brand/logo/recortado/icono-clara.svg', import.meta.url).href

const props = withDefaults(defineProps<{ size?: number; variant?: 'color' | 'blanco' }>(), {
  size: 32,
  variant: 'color',
})
</script>

<!-- Decorativo: en todos los usos el nombre "RedMédica" va escrito al lado. -->
<template>
  <img :src="variant === 'blanco' ? iconoBlanco : iconoColor" :style="{ height: props.size + 'px', width: 'auto' }" alt="" aria-hidden="true" />
</template>
