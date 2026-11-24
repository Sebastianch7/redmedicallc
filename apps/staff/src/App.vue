<script setup lang="ts">
/**
 * Shell de index.html: barra superior + rail de navegación + contenido —
 * igual a las líneas 1363-1406 (markup) y 1866-1886 (`routeBySession()`).
 * El rail (`Sidebar.vue`) y el ruteo por módulo (`core/moduloShell.ts`) se
 * arman recién acá (T4.agenda), primer módulo que efectivamente necesita
 * navegar entre pantallas — con `usuarios`/`profesionales`/`clinica` (todos
 * modales sobre la barra superior) no hacía falta.
 *
 * **Tiempo real (T4.control.4):** `iniciarEscuchaEnVivo()` es igual a
 * `escucharEnVivo()` de index.html:5296-5329 — un solo canal
 * `clinica-<orgId>` con tres suscripciones (`patient_messages`,
 * `patient_requests` para Control médico; `patient_links` para "Accesos al
 * portal", T4.adm.5). Se arma acá, no en cada módulo, porque el original
 * también es un único canal global. A diferencia del original, si el canal
 * llega a existir sí se limpia al desmontar (`onUnmounted`/`removeChannel`)
 * — el original nunca lo cierra.
 */
import { onMounted, onUnmounted, computed, watch } from 'vue'
import { BrandMark, Icon, IconSprite, NotifyHost, useNotify } from '@redmedica/ui-kit'
import { sb } from './core/supabase'
import { useEstadoStaff } from './core/estado'
import { useMarca } from './core/useMarca'
import { useArranque } from './core/useArranque'
import { useBienvenida } from './core/useBienvenida'
import { useMiPerfil } from './core/useMiPerfil'
import { useSeguridad } from './core/useSeguridad'
import { can } from './core/roleAccess'
import { titleCase } from './core/titleCase'
import { nombreRol } from './core/roleAccess'
import { useModuloShell } from './core/moduloShell'
import PantallaAcceso from './components/PantallaAcceso.vue'
import PantallaMfaVerify from './components/PantallaMfaVerify.vue'
import PantallaCambiarClave from './components/PantallaCambiarClave.vue'
import PantallaSinClinica from './components/PantallaSinClinica.vue'
import Plataforma from './modules/plataforma/views/Plataforma.vue'
import Sidebar from './components/Sidebar.vue'
import ModalCargaMasiva from './modules/resultados/components/ModalCargaMasiva.vue'
import ModalBienvenida from './components/ModalBienvenida.vue'
import ModalMiPerfil from './components/ModalMiPerfil.vue'
import ModalSeguridad from './components/ModalSeguridad.vue'
import VideollamadaOverlay from './components/VideollamadaOverlay.vue'
import ModuloPendiente from './components/ModuloPendiente.vue'
import Usuarios from './modules/usuarios/views/Usuarios.vue'
import ModalesDocumentos from './modules/documentos/components/ModalesDocumentos.vue'
import ModalIndicaciones from './modules/indicaciones/components/ModalIndicaciones.vue'
// Una sola alerta de receta para toda la app: la usan el editor de recetas y la indicación rápida, en cualquier pantalla.
import ModalAlertaReceta from './modules/urgencia/components/ModalAlertaReceta.vue'
import { useProfesionales } from './modules/profesionales/composables/useProfesionales'
import ModalProfesionales from './modules/profesionales/views/ModalProfesionales.vue'
import ModalProfesionalEdit from './modules/profesionales/views/ModalProfesionalEdit.vue'
import ModalPublicaciones from './modules/profesionales/views/ModalPublicaciones.vue'
import ModalMiPerfilPublico from './modules/profesionales/views/ModalMiPerfilPublico.vue'
import { useMiPerfilPublico } from './modules/profesionales/composables/useMiPerfilPublico'
import { useClinica } from './modules/clinica/composables/useClinica'
import ModalClinica from './modules/clinica/views/ModalClinica.vue'
import ModalClaveJefatura from './modules/administracion/components/ModalClaveJefatura.vue'
import ModalPagos from './modules/administracion/components/ModalPagos.vue'
import { usePagos } from './modules/administracion/composables/usePagos'
import { usePortalAccesos } from './modules/administracion/composables/usePortalAccesos'
import { useControl } from './modules/control/composables/useControl'
import Agenda from './modules/agenda/views/Agenda.vue'
import Agendamiento from './modules/agendamiento/views/Agendamiento.vue'
import ModalIngresoExistente from './modules/agendamiento/components/ModalIngresoExistente.vue'
import ModalFichaPaciente from './modules/pacientes/components/ModalFichaPaciente.vue'
import Urgencia from './modules/urgencia/views/Urgencia.vue'
import Hospitalizacion from './modules/hospitalizacion/views/Hospitalizacion.vue'
import Administracion from './modules/administracion/views/Administracion.vue'
import Control from './modules/control/views/Control.vue'

const { role, orgId, userName, orgName, esAdminPlataforma, myProfId } = useEstadoStaff()
const { pantalla, arrancar, salir } = useArranque()
const { marca, cargarDesdeUrl, cargarDeOrg } = useMarca()
const { mostrarSiCorresponde: mostrarBienvenida } = useBienvenida()
const { abrir: abrirMiPerfil } = useMiPerfil()
const { abrir: abrirMiPerfilPublico } = useMiPerfilPublico()
const { abrir: abrirSeguridad } = useSeguridad()
const { abrir: abrirProfesionales } = useProfesionales()
const { abrir: abrirClinica } = useClinica()
const { modulo, elegirModuloInicial, mostrarModulo } = useModuloShell()
const { mostrarCampana, textoCampana, abrir: abrirPagos, iniciarRefrescoAutomatico } = usePagos()
const { refrescarBadge: refrescarBadgePortal } = usePortalAccesos()
const { refrescarBadge: refrescarBadgeControl, cargar: recargarControl, alLlegarMensaje } = useControl()
const { toast } = useNotify()

let canalVivo: ReturnType<typeof sb.channel> | null = null

function iniciarEscuchaEnVivo(): void {
  if (canalVivo || !orgId.value) return
  try {
    canalVivo = sb
      .channel('clinica-' + orgId.value)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'patient_messages', filter: `organization_id=eq.${orgId.value}` }, (payload) => {
        const m = (payload.new || {}) as { sender?: string; patient_id?: string | null; body?: string | null }
        if (m.sender !== 'paciente') return
        void alLlegarMensaje(m, modulo.value === 'control')
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'patient_requests', filter: `organization_id=eq.${orgId.value}` }, () => {
        void refrescarBadgeControl()
        if (modulo.value === 'control') void recargarControl()
        toast('Solicitud nueva de un paciente', 'info')
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'patient_links', filter: `organization_id=eq.${orgId.value}` }, () => {
        void refrescarBadgePortal()
        toast('Alguien pidió acceso al portal', 'info')
      })
      .subscribe()
  } catch {
    // Igual a index.html:5327: si el tiempo real falla, el sistema sigue andando igual.
  }
}

onUnmounted(() => {
  if (canalVivo) sb.removeChannel(canalVivo)
})

const quien = computed(() => {
  if (!userName.value) return ''
  const nombre = titleCase(userName.value)
  const rol = nombreRol(role.value)
  const clinica = orgName.value ? titleCase(orgName.value) : ''
  return [nombre, rol, clinica].filter(Boolean).join(' · ')
})

// Igual al final de `applyRole()` (index.html:2419-2424): restaura el último módulo o el primero disponible, recién cuando el rol ya está cargado.
// La campanita de pagos también arranca acá (index.html:2397 + el `setInterval` de :5893) — necesita el rol/org ya cargados.
watch(pantalla, (p) => {
  if (p === 'app') {
    void cargarDeOrg(orgId.value)
    elegirModuloInicial()
    iniciarRefrescoAutomatico()
    void refrescarBadgePortal()
    void refrescarBadgeControl()
    iniciarEscuchaEnVivo()
    void mostrarBienvenida()
  }
})

onMounted(async () => {
  console.info('[staff] cliente Supabase listo:', Boolean(sb))
  void cargarDesdeUrl()
  await arrancar()
  // Igual a index.html:1867: escucha cambios de sesión (entrar/salir en otra pestaña, expirar, etc.).
  sb.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') {
      location.reload()
      return
    }
    if (event === 'SIGNED_IN') arrancar()
  })
})
</script>

<template>
  <PantallaAcceso v-if="pantalla === 'acceso'" />
  <PantallaMfaVerify v-else-if="pantalla === 'mfa'" />
  <PantallaCambiarClave v-else-if="pantalla === 'cambiar-clave'" />
  <PantallaSinClinica v-else-if="pantalla === 'sin-clinica'" />

  <div v-else-if="pantalla === 'app'" class="shell">
    <div class="topbar">
      <div class="brand">
        <img v-if="marca?.logo_url" :src="marca.logo_url" :alt="marca.nombre" class="brand-logo-clinica" />
        <BrandMark v-else :size="30" />
        <div>
          <div class="clinic">{{ marca ? marca.nombre : 'RedMédica' }}</div>
          <div class="clinic-sub">{{ marca ? marca.direccion || orgName : orgName || '—' }}</div>
        </div>
      </div>
      <div class="spacer"></div>
      <div class="topbar-actions">
        <button v-if="mostrarCampana" id="campana-pagos" class="btn btn-ghost" title="Pagos esperando verificación" aria-label="Pagos esperando verificación" @click="abrirPagos">
          <span aria-hidden="true"><Icon name="campana" :size="18" /></span><span class="campana-n">{{ textoCampana }}</span>
        </button>
        <button v-if="can('clinic')" class="btn btn-ghost" @click="abrirClinica">Datos de la clínica</button>
        <button v-if="can('prof')" class="btn btn-ghost" @click="abrirProfesionales">Profesionales</button>
        <button v-if="can('users')" class="btn btn-ghost" @click="mostrarModulo('usuarios')">Usuarios</button>
        <span class="who">{{ quien || '—' }}</span>
        <button v-if="myProfId" class="btn btn-ghost" title="Mi perfil público y publicaciones" @click="abrirMiPerfilPublico"><Icon name="megafono" :size="18" /> Mi perfil público</button>
        <button class="btn btn-ghost" title="Mis datos profesionales" aria-label="Mis datos profesionales" @click="abrirMiPerfil"><Icon name="persona" :size="18" /></button>
        <button class="btn btn-ghost" title="Seguridad y doble factor" aria-label="Seguridad y doble factor" @click="abrirSeguridad"><Icon name="candado" :size="18" /></button>
        <button class="btn btn-ghost" @click="salir">Cerrar sesión</button>
      </div>
    </div>

    <div class="app-body">
      <Sidebar />
      <div class="app-main">
        <Agenda v-if="modulo === 'agenda'" />
        <Agendamiento v-else-if="modulo === 'agendamiento'" />
        <Urgencia v-else-if="modulo === 'urgencia'" />
        <Hospitalizacion v-else-if="modulo === 'hospitalizacion'" />
        <Administracion v-else-if="modulo === 'administracion'" />
        <Control v-else-if="modulo === 'control'" />
        <Usuarios v-else-if="modulo === 'usuarios'" />
        <Plataforma v-else-if="modulo === 'plataforma' && esAdminPlataforma" />
        <ModuloPendiente v-else :nombre="modulo" />
      </div>
    </div>
  </div>

  <ModalProfesionales />
  <ModalProfesionalEdit />
  <ModalMiPerfilPublico />
  <ModalPublicaciones />
  <ModalClinica />
  <ModalClaveJefatura />
  <ModalPagos />
  <ModalIngresoExistente />
  <ModalFichaPaciente />
  <ModalBienvenida />
  <ModalMiPerfil />
  <ModalSeguridad />
  <ModalCargaMasiva />
  <ModalesDocumentos />
  <ModalIndicaciones />
  <ModalAlertaReceta />
  <VideollamadaOverlay />
  <NotifyHost />
  <IconSprite />
  <div id="print-area"></div>
</template>
