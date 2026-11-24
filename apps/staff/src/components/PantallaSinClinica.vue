<script setup lang="ts">
/** Igual a `pantallaSinClinica()` de index.html:2308-2346. */
import { computed, onMounted, ref } from 'vue'
import { Icon } from '@redmedica/ui-kit'
import { useArranque } from '../core/useArranque'
import { cargarMiSolicitud, type MiSolicitud } from '../modules/usuarios/api'
import { nombreRol } from '../core/roleAccess'
import { PORTAL_URL } from '@redmedica/supabase-client'
import { useEstadoStaff } from '../core/estado'
import Plataforma from '../modules/plataforma/views/Plataforma.vue'

const { esPacienteEnPuertaEquivocada, correoSesion, salirDeTodo } = useArranque()
// La administración de RedMédica no necesita pertenecer a una clínica: ve directo su panel.
const { esAdminPlataforma } = useEstadoStaff()

// Pedido de ingreso pendiente o acceso quitado (`mi_solicitud()`, supabase/_respaldo_permisos/2026-10-04).
const solicitud = ref<MiSolicitud | null>(null)
onMounted(async () => {
  if (!esPacienteEnPuertaEquivocada.value) solicitud.value = await cargarMiSolicitud()
})

const titulo = computed(() => {
  if (esPacienteEnPuertaEquivocada.value) return 'Esta es la entrada del personal de la clínica'
  if (solicitud.value?.estado === 'pendiente') return 'Tu pedido está esperando aprobación'
  if (solicitud.value?.estado === 'sin_acceso') return 'Ya no tenés acceso a esta clínica'
  return 'Tu usuario todavía no está en ninguna clínica'
})

const texto = computed(() => {
  if (esPacienteEnPuertaEquivocada.value) return 'Tu cuenta es de paciente. Para ver tus resultados, recetas y hablar con tu médico, entrá por la app de RedMédica.'
  const s = solicitud.value
  const clinica = s?.clinica || 'la clínica'
  if (s?.estado === 'pendiente') {
    const rol = s.rol ? ` como ${nombreRol(s.rol)}` : ''
    return `Pediste unirte a ${clinica}${rol}. La dirección de la clínica tiene que darte acceso; cuando lo haga, volvé a entrar.`
  }
  if (s?.estado === 'sin_acceso') return `La dirección de ${clinica} te quitó el acceso. Si creés que es un error, hablá con ellos.`
  return 'Pedile a la administración de tu clínica que te agregue con el código de la clínica. Mientras tanto no hay nada que mostrar acá.'
})
</script>

<template>
  <div v-if="esAdminPlataforma" class="psc-admin">
    <div class="psc-barra">
      {{ correoSesion }}
      <button class="btn btn-ghost" @click="salirDeTodo">Cerrar sesión</button>
    </div>
    <Plataforma />
  </div>
  <div v-else class="psc-fondo">
    <div class="psc-tarjeta">
      <div class="psc-icono">
        <Icon :name="esPacienteEnPuertaEquivocada ? 'pantalla' : 'clinica'" :size="40" />
      </div>
      <h1 class="psc-titulo">
        {{ titulo }}
      </h1>
      <p class="psc-texto">
        {{ texto }}
      </p>
      <p v-if="correoSesion" class="psc-sesion">Sesión iniciada como {{ correoSesion }}</p>
      <div class="psc-acciones">
        <a
          v-if="esPacienteEnPuertaEquivocada"
          :href="PORTAL_URL"
          class="psc-ir"
          >Ir a la app</a
        >
        <button
          class="psc-salir"
          @click="salirDeTodo"
        >
          Cerrar sesión
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.psc-admin{min-height:100vh;background:var(--bg)}
.psc-barra{display:flex;justify-content:flex-end;gap:10px;align-items:center;padding:10px 18px;background:var(--surface);border-bottom:1px solid var(--border);font-size:13px;color:var(--ink-soft)}
.psc-fondo{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:var(--bg);font-family:var(--font-ui)}
.psc-tarjeta{max-width:460px;background:var(--surface);border-radius:var(--radius);padding:32px;box-shadow:var(--shadow);text-align:center}
.psc-icono{font-size:40px;margin-bottom:12px;display:flex;justify-content:center}
.psc-titulo{font-size:20px;margin:0 0 10px;color:var(--ink);font-family:var(--font-display)}
.psc-texto{color:var(--ink-soft);font-size:14.5px;line-height:1.55;margin:0 0 22px}
.psc-sesion{color:var(--ink-faint);font-size:12.5px;margin:0 0 22px}
.psc-acciones{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.psc-ir{background:var(--primary);color:#fff;text-decoration:none;padding:11px 20px;border-radius:var(--radius-sm);font-weight:600;font-size:14px;font-family:var(--font-display)}
.psc-salir{background:var(--surface);color:var(--ink-soft);border:1px solid var(--border-strong);padding:11px 20px;border-radius:var(--radius-sm);font-weight:600;font-size:14px;font-family:var(--font-display);cursor:pointer}
</style>
