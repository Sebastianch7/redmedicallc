<script setup lang="ts">
/**
 * Arriba de todo, como en cualquier red profesional: quién sos, en cuántas
 * clínicas estás y qué plan tenés. Igual a `tarjetaPerfil()` de
 * portal.html:1141-1165.
 */
import { computed } from 'vue'
import Icon from '../../../core/Icon.vue'
import { useEstadoPortal, ir } from '../../../core/estado'
import { iniciales } from '../../../core/iniciales'

const { datos, clinicas, inicio } = useEstadoPortal()

const paciente = computed(() => datos.value!.paciente)
const activas = computed(() => clinicas.value.filter((c) => c.estado === 'activo').length)
const planVigente = computed(() => inicio.value?.plan_vigente)
</script>

<template>
  <div class="perfil-card">
    <div class="perfil-banda"></div>
    <div class="perfil-cuerpo">
      <div class="av-med perfil-av">{{ iniciales(paciente.nombre) }}</div>
      <div class="perfil-nom">{{ paciente.nombre }}</div>
      <div class="perfil-sub">{{ paciente.documento || '' }}</div>
      <div class="perfil-chips">
        <button class="chip-p" @click="ir('clinicas')">
          <Icon name="clinica" :size="15" className="ico" /> {{ activas }} {{ activas === 1 ? 'clínica' : 'clínicas' }}
        </button>
        <button class="chip-p" @click="ir('historia')"><Icon name="agenda" :size="15" className="ico" /> Mi historia</button>
        <button v-if="planVigente" class="chip-p on" @click="ir('membresia')"><Icon name="verificado" :size="15" className="ico" /> Plan activo</button>
        <button v-else class="chip-p" @click="ir('membresia')"><Icon name="verificado" :size="15" className="ico" /> Membresía</button>
      </div>
    </div>
  </div>
</template>
