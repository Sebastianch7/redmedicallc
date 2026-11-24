<script setup lang="ts">
/**
 * Igual a `pieApp()` de portal.html:1296-1313. Sin pie, una app parece una
 * demo; con pie parece algo que alguien mantiene — y acá va lo que
 * legalmente hay que decir: qué es esto y qué no es.
 */
import Icon from '../core/Icon.vue'
import { ir } from '../core/estado'
import { useHojaCuenta } from '../core/useHojaCuenta'

const VERSION_APP = 'v1.0'
const { abrir } = useHojaCuenta()
</script>

<template>
  <div class="pie-app">
    <div class="filas">
      <button class="fila" @click="ir('permisos')"><Icon name="escudo" :size="18" className="sm" />Privacidad y permisos</button>
      <button class="fila" @click="ir('clinicas')"><Icon name="clinica" :size="18" className="sm" />Mis clínicas</button>
      <button class="fila" @click="abrir()"><Icon name="persona" :size="18" className="sm" />Mi cuenta</button>
    </div>
    <b class="t-gris">RedMédica te conecta con profesionales de la salud.</b>
    No damos diagnóstico ni indicaciones: quien te atiende y guía tu tratamiento es tu médico. En una
    emergencia no uses la app — llamá a emergencias o andá al centro de salud más cercano.
    <div class="pie-version">RedMédica {{ VERSION_APP }} · Venezuela</div>
  </div>
</template>

<style scoped>
.pie-version{margin-top:.6rem;opacity:.8}
</style>
