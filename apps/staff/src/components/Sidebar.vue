<script setup lang="ts">
/**
 * Igual a `<nav class="sidebar">` de index.html:1391-1405 + `toggleSideGroup()`
 * (index.html:6462). El badge de "Control médico" (`refreshControlBadge()`,
 * T4.control.4) se alimenta de `useControl().badge` — el refresco inicial y
 * en vivo se arma en `App.vue`.
 *
 * **Hallazgo real (2026-09-07, corregido acá):** el botón "Administración"
 * del original no llama a `showModule('administracion')` directo — llama a
 * `openAdminModule()` (index.html:9069-9093), que primero pregunta al
 * servidor si la organización configuró una "clave de jefatura" y, si la
 * hay, la exige antes de entrar (`useClaveJefatura`, T4.adm.3). Este gate
 * se había quedado afuera en T4.adm.1; se agrega acá sin reabrir esa tarea.
 */
import { ref, watch } from 'vue'
import { can } from '../core/roleAccess'
import { useEstadoStaff } from '../core/estado'
import { useModuloShell, type Modulo } from '../core/moduloShell'
import { useClaveJefatura } from '../modules/administracion/composables/useClaveJefatura'
import { useControl } from '../modules/control/composables/useControl'
import { useCargaMasiva } from '../modules/resultados/composables/useCargaMasiva'

const { modulo, mostrarModulo } = useModuloShell()
const { esAdminPlataforma, orgId } = useEstadoStaff()
const { intentarAbrir } = useClaveJefatura()
const { badge: badgeControl } = useControl()

/** El contador late cuando sube: se nota que llegó algo sin tener que mirarlo fijo. */
const latido = ref(false)
watch(badgeControl, (n, antes) => {
  if (n <= (antes || 0)) return
  latido.value = false
  requestAnimationFrame(() => {
    latido.value = true
    setTimeout(() => (latido.value = false), 900)
  })
})
const { abrir: abrirCargaResultados } = useCargaMasiva()
const ambulatorioColapsado = ref(false)

function ir(m: Modulo): void {
  mostrarModulo(m)
}

function irAdministracion(): void {
  void intentarAbrir(() => ir('administracion'))
}
</script>

<template>
  <nav class="sidebar">
    <!-- La administración de RedMédica sin clínica no tiene nada asistencial: solo Plataforma. -->
    <template v-if="orgId">
    <div class="side-area">Asistencial</div>
    <button v-if="can('agendamiento')" class="side-btn" :class="{ active: modulo === 'agendamiento' }" @click="ir('agendamiento')">
      <span class="si"
        ><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3M11 8v6M8 11h6" /></svg
      ></span>
      Agendamiento
    </button>
    <div class="side-group" :class="{ collapsed: ambulatorioColapsado }">
      <button class="side-group-h" @click="ambulatorioColapsado = !ambulatorioColapsado">
        <span class="sgi"
          ><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 3v6a5 5 0 0 0 10 0V3" /><circle cx="18" cy="15" r="2.5" /><path d="M9 14v1a6 6 0 0 0 6.5 6" /></svg
        ></span>
        <span class="u-flex-1">Ambulatorio</span> <span class="sg-arrow">▾</span>
      </button>
      <div class="side-group-body">
        <button v-if="can('agenda')" class="side-btn" :class="{ active: modulo === 'agenda' }" @click="ir('agenda')">
          <span class="si"
            ><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="4" width="18" height="17" rx="2.5" /><path d="M3 9h18M8 2v4M16 2v4" /></svg
          ></span>
          Centro médico
        </button>
        <button v-if="can('urgencia')" class="side-btn" :class="{ active: modulo === 'urgencia' }" @click="ir('urgencia')">
          <span class="si"
            ><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
              <path d="M9.5 3h5v5.5H20v5h-5.5V19h-5v-5.5H4v-5h5.5z" /></svg
          ></span>
          Urgencias
        </button>
      </div>
    </div>
    </template>
    <button v-if="can('hospitalizacion')" class="side-btn" :class="{ active: modulo === 'hospitalizacion' }" @click="ir('hospitalizacion')">
      <span class="si"
        ><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 8v11M4 13h12a4 4 0 0 1 4 4v2M4 19h16" /><circle cx="8.5" cy="10.5" r="1.6" /></svg
      ></span>
      Hospitalización
    </button>
    <button v-if="can('control')" class="side-btn" :class="{ active: modulo === 'control' }" @click="ir('control')">
      <span class="si"
        ><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg
      ></span>
      Control médico
      <span v-if="badgeControl > 0" class="side-badge" :class="{ latido }">{{ badgeControl }}</span>
    </button>
    <button v-if="can('resultados')" class="side-btn" @click="abrirCargaResultados">
      <span class="si"
        ><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3" /><path d="M7.5 15h9" /></svg
      ></span>
      Cargar resultados
    </button>
    <div v-if="can('administracion') || can('users')" class="side-area">Administrativo</div>
    <button v-if="can('administracion')" class="side-btn" :class="{ active: modulo === 'administracion' }" @click="irAdministracion">
      <span class="si"
        ><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 20V11M10 20V4M16 20v-7M21 20H3" /></svg
      ></span>
      Administración
    </button>
    <button v-if="can('users')" class="side-btn" :class="{ active: modulo === 'usuarios' }" @click="ir('usuarios')">
      <span class="si"
        ><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg
      ></span>
      Usuarios y permisos
    </button>
    <template v-if="esAdminPlataforma">
      <div class="side-area">RedMédica</div>
      <button class="side-btn" :class="{ active: modulo === 'plataforma' }" @click="ir('plataforma')">
        <span class="si"
          ><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z" /><path d="M9 12l2 2 4-4" /></svg
        ></span>
        Plataforma
      </button>
    </template>
  </nav>
</template>
