<script setup lang="ts">
/**
 * Una fila de acceso: ícono en cuadro, título, subtítulo con lo que hay
 * nuevo, contador si corresponde y flecha. Igual a `accesoFila()` de
 * portal.html:1123-1131 — siempre la misma forma, para que una pantalla se
 * lea sin pensar.
 *
 * El ícono del cuadro es del set de marca (fondo claro, no cambia de color con
 * el estado); la flecha sigue siendo del sprite (hereda el gris del texto).
 */
import { MarcaIcon, type MarcaIconName } from '@redmedica/ui-kit'
import Icon from '../core/Icon.vue'

defineProps<{ icono: MarcaIconName; titulo: string; sub: string; cuantos?: number }>()
defineEmits<{ click: [] }>()
</script>

<template>
  <button class="acc-b" @click="$emit('click')">
    <span class="cuadro"><MarcaIcon :name="icono" :size="20" /></span>
    <span class="txt"><span class="t">{{ titulo }}</span><span class="s">{{ sub }}</span></span>
    <span v-if="cuantos" class="n">{{ cuantos > 99 ? '99+' : cuantos }}</span>
    <Icon name="derecha" :size="18" className="sm fl" />
  </button>
</template>
