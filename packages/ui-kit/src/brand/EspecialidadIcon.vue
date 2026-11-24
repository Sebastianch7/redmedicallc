<script setup lang="ts">
/**
 * Ícono real de especialidad médica (06-iconografia-ilustracion.md, 19
 * especialidades en `assets/brand/icons/especialidades/`) — a partir del
 * nombre visible de la especialidad (tal como lo devuelve el backend,
 * ej. "Cardiología"), normaliza a slug y busca el SVG correspondiente.
 * Si la especialidad no tiene ícono propio (ej. "Oncología",
 * "Otorrinolaringología" — no están en el set de marca) cae al ícono
 * genérico `salud-y-atencion/especialidad.svg`.
 *
 * Reemplaza los dos parches previos que sustituían esto: el emoji 🩺 de
 * `directorio` (viene del backend, `e.icono`, sin relación con la marca) y
 * el mapeo `ICO_ESP` de `portal` que reusaba íconos genéricos del sprite
 * sin relación real con cada especialidad (Cardiología→'signos',
 * Urología→'red', etc. — ver `apps/portal/src/modules/red/composables/useRed.ts`).
 *
 * Los 19 `new URL(...)` son explícitos (no `import.meta.glob`) a propósito
 * — `import.meta.glob` necesita los tipos de `vite/client`, que solo las
 * apps tienen como dependencia; este componente lo consumen también
 * paquetes sin Vite (ver el bug de T5.dis.1 con `BrandMark.vue`).
 */
// Rutas literales, una por una: Vite solo detecta y emite el asset de un
// `new URL('...', import.meta.url)` con string literal. Con un helper que arma la
// ruta (`${base}${f}.svg`), en dev funcionaba pero el build no emitía los SVG
// y la imagen quedaba rota en producción.
const especialidades: Record<string, string> = {
  cardiologia: new URL('../../assets/brand/icons/especialidades/cardiologia.svg', import.meta.url).href,
  dermatologia: new URL('../../assets/brand/icons/especialidades/dermatologia.svg', import.meta.url).href,
  endocrinologia: new URL('../../assets/brand/icons/especialidades/endocrinologia.svg', import.meta.url).href,
  gastroenterologia: new URL('../../assets/brand/icons/especialidades/gastroenterologia.svg', import.meta.url).href,
  geriatria: new URL('../../assets/brand/icons/especialidades/geriatria.svg', import.meta.url).href,
  ginecologia: new URL('../../assets/brand/icons/especialidades/ginecologia.svg', import.meta.url).href,
  'medicina-critica-y-cuidados-intensivos': new URL('../../assets/brand/icons/especialidades/medicina-critica-y-cuidados-intensivos.svg', import.meta.url).href,
  'medicina-general': new URL('../../assets/brand/icons/especialidades/medicina-general.svg', import.meta.url).href,
  'medicina-interna': new URL('../../assets/brand/icons/especialidades/medicina-interna.svg', import.meta.url).href,
  neumonologia: new URL('../../assets/brand/icons/especialidades/neumonologia.svg', import.meta.url).href,
  neurologia: new URL('../../assets/brand/icons/especialidades/neurologia.svg', import.meta.url).href,
  nutricion: new URL('../../assets/brand/icons/especialidades/nutricion.svg', import.meta.url).href,
  oftalmologia: new URL('../../assets/brand/icons/especialidades/oftalmologia.svg', import.meta.url).href,
  pediatria: new URL('../../assets/brand/icons/especialidades/pediatria.svg', import.meta.url).href,
  psicologia: new URL('../../assets/brand/icons/especialidades/psicologia.svg', import.meta.url).href,
  psiquiatria: new URL('../../assets/brand/icons/especialidades/psiquiatria.svg', import.meta.url).href,
  reumatologia: new URL('../../assets/brand/icons/especialidades/reumatologia.svg', import.meta.url).href,
  traumatologia: new URL('../../assets/brand/icons/especialidades/traumatologia.svg', import.meta.url).href,
  urologia: new URL('../../assets/brand/icons/especialidades/urologia.svg', import.meta.url).href,
}

const generico = new URL('../../assets/brand/icons/salud-y-atencion/especialidad.svg', import.meta.url).href

function slug(nombre: string): string {
  return nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function urlPara(nombre: string): string {
  return especialidades[slug(nombre)] ?? generico
}

const props = withDefaults(defineProps<{ nombre: string; size?: number }>(), { size: 24 })
</script>

<!-- Decorativo: en todos los usos el nombre de la especialidad va escrito al lado
     (con alt=nombre, un lector de pantalla lo leía dos veces). -->
<template>
  <img :src="urlPara(props.nombre)" :width="props.size" :height="props.size" alt="" aria-hidden="true" />
</template>
