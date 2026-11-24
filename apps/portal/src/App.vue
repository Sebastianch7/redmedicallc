<script setup lang="ts">
/**
 * Shell de portal.html: barra superior, contenido central según `seccion` y
 * nav inferior — igual a las líneas 604-629 (markup) y 927-978 (`ir()`/`render()`).
 * Desde 1024px el mismo marcado se acomoda como escritorio (ver style.css,
 * bloque ESCRITORIO): la nav pasa a ser un menú lateral.
 */
import { computed, onMounted, ref, watch } from 'vue'
import { BrandLogo, NotifyHost } from '@redmedica/ui-kit'
import { sb } from './core/supabase'
import IconSprite from './core/IconSprite.vue'
import Icon from './core/Icon.vue'
import { ir, useEstadoPortal, type Seccion } from './core/estado'
import { useArranque } from './core/useArranque'
import { useMarca } from './core/useMarca'
import { useFicha } from './core/useFicha'
import { useHojaCuenta } from './core/useHojaCuenta'
import { useProximamente } from './core/proximamente'
import { iniciales } from './core/iniciales'
import PantallaAcceso from './components/PantallaAcceso.vue'
import PantallaVincular from './components/PantallaVincular.vue'
import PantallaTerminos from './components/PantallaTerminos.vue'
import PantallaEsPersonal from './components/PantallaEsPersonal.vue'
import HojaCuenta from './components/HojaCuenta.vue'
import ModuloEnMigracion from './components/ModuloEnMigracion.vue'
import Inicio from './modules/inicio/views/Inicio.vue'
import Ficha from './modules/ficha/views/Ficha.vue'
import Resultados from './modules/resultados/views/Resultados.vue'
import Recetas from './modules/recetas/views/Recetas.vue'
import Clinicas from './modules/clinicas/views/Clinicas.vue'
import Historia from './modules/historia/views/Historia.vue'
import Permisos from './modules/permisos/views/Permisos.vue'
import Novedades from './modules/novedades/views/Novedades.vue'
import DescargaOverlay from './components/DescargaOverlay.vue'
import PerfilMedicoOverlay from './components/PerfilMedicoOverlay.vue'
import Red from './modules/red/views/Red.vue'
import Accesos from './modules/accesos/views/Accesos.vue'
import Chat from './modules/chat/views/Chat.vue'
import Teleconsultas from './modules/teleconsultas/views/Teleconsultas.vue'
import Solicitudes from './modules/solicitudes/views/Solicitudes.vue'
import Membresia from './modules/membresia/views/Membresia.vue'
import { leerVueltaDePago } from './core/pagoOnline'
import { useNotify } from '@redmedica/ui-kit'
import ModalPago from './components/ModalPago.vue'
import VideollamadaOverlay from './components/VideollamadaOverlay.vue'

const { datos, clinicas, ficha, seccion, inicio } = useEstadoPortal()
const { pantalla, arrancar } = useArranque()
const { marca, cargarDesdeUrl } = useMarca()
void cargarDesdeUrl()
const { cargando, error, cargar } = useFicha()
const { abrir: abrirCuenta } = useHojaCuenta()
const { mensaje: mensajeProximamente } = useProximamente()

const TITULOS: Record<Seccion, string> = {
  inicio: 'Mi salud',
  resultados: 'Mis resultados',
  recetas: 'Recetas y órdenes',
  novedades: 'Feed',
  chat: 'Chat con mi médico',
  red: 'Consultar un médico',
  ficha: 'Mi ficha',
  clinicas: 'Mis clínicas',
  historia: 'Mi historia completa',
  teleconsultas: 'Mis videollamadas',
  permisos: 'Quién puede ver mi información',
  accesos: 'Quién vio mi información',
  solicitudes: 'Mis solicitudes',
  membresia: 'Membresía',
}

const titulo = computed(() => TITULOS[seccion.value] || 'Mi salud')
const activas = computed(() => clinicas.value.filter((c) => c.estado === 'activo'))
const avatarYo = computed(() => (datos.value ? iniciales(datos.value.paciente.nombre) : ''))
const puntoChat = computed(() => inicio.value?.mensajes_sin_leer || 0)
/** El punto del Chat late cuando sube: se nota que llegó un mensaje sin tener que mirarlo fijo. */
const latidoChat = ref(false)
watch(puntoChat, (n, antes) => {
  if (n <= (antes || 0)) return
  latidoChat.value = false
  requestAnimationFrame(() => {
    latidoChat.value = true
    setTimeout(() => (latidoChat.value = false), 900)
  })
})

const NAV: Array<{ seccion: Seccion; icono: string; texto: string }> = [
  { seccion: 'inicio', icono: 'inicio', texto: 'Inicio' },
  { seccion: 'resultados', icono: 'lab', texto: 'Resultados' },
  { seccion: 'chat', icono: 'chat', texto: 'Chat' },
  { seccion: 'novedades', icono: 'promo', texto: 'Feed' },
  { seccion: 'red', icono: 'red', texto: 'Consultar' },
]

function onCambiarClinica(e: Event): void {
  ficha.value = (e.target as HTMLSelectElement).value
}

// Igual a portal.html:754 (`await cargar()` al final de `arrancar()`), pero
// reactivo: cubre el arranque inicial, el login, `reclamar()` (que reintenta
// `arrancar()` por `setTimeout`) y el cambio de clínica activa con un solo
// mecanismo, sin duplicar la llamada en cada uno de esos call-sites.
watch(ficha, (id) => {
  if (id) cargar()
})

onMounted(async () => {
  console.info('[portal] cliente Supabase listo:', Boolean(sb))
  // Vuelta del checkout de Flow (?pago=…): se lee antes de arrancar y se avisa cuando la app ya está a la vista.
  const vuelta = leerVueltaDePago()
  await arrancar()
  if (vuelta) avisarVueltaDePago(vuelta)
})

const { toast } = useNotify()
function avisarVueltaDePago(v: { estado: string; concepto: string }): void {
  const destino: Seccion = v.concepto === 'plan_paciente' ? 'membresia' : 'teleconsultas'
  if (v.estado === 'confirmado') {
    toast(v.concepto === 'plan_paciente' ? 'Pago confirmado: tu membresía ya está activa.' : 'Pago confirmado: la sala se habilita a la hora de tu consulta.', 'ok', 7000)
  } else if (v.estado === 'rechazado') {
    toast('El pago no se completó. No se te cobró nada; podés intentar de nuevo.', 'err', 8000)
  } else {
    toast('Tu pago está en proceso. Te avisamos cuando se confirme.', 'info', 8000)
  }
  ir(destino)
}
</script>

<template>
  <IconSprite />

  <PantallaTerminos v-if="pantalla === 'terminos'" />
  <PantallaEsPersonal v-else-if="pantalla === 'es-personal'" />
  <PantallaAcceso v-else-if="pantalla === 'acceso'" />
  <PantallaVincular v-else-if="pantalla === 'vincular'" />

  <div v-else-if="pantalla === 'app'" class="shell">
    <header class="top">
      <div class="top-fila">
        <div v-if="marca" class="top-marca top-marca-clinica">
          <img v-if="marca.logo_url" :src="marca.logo_url" :alt="marca.nombre" />
          <span v-else>{{ marca.nombre }}</span>
        </div>
        <div v-else class="top-marca"><BrandLogo :alto="33" /></div>
        <button class="top-ico" aria-label="Mi cuenta" @click="abrirCuenta">
          <span class="av-yo">{{ avatarYo }}</span>
        </button>
      </div>
      <h2>{{ titulo }}</h2>
      <select v-if="clinicas.length" :value="ficha" @change="onCambiarClinica">
        <option v-for="c in clinicas" :key="c.ficha_id" :value="c.ficha_id" :disabled="c.estado !== 'activo'">
          {{ c.clinica }}{{ c.estado !== 'activo' ? ' — ' + c.estado : '' }}
        </option>
      </select>
    </header>

    <main :class="'sec-' + seccion">
      <div v-if="mensajeProximamente" class="aviso info">{{ mensajeProximamente }}</div>

      <template v-if="!activas.length">
        <div class="aviso warn">
          Tu solicitud está esperando que la clínica la autorice. Mientras tanto podés usar <b>Consultar</b> para una
          teleconsulta.
        </div>
        <Clinicas />
      </template>
      <div v-else-if="cargando || !datos" class="cargando">Cargando tu información…</div>
      <div v-else-if="error" class="aviso err">No pudimos abrir esta ficha: {{ error }}</div>
      <template v-else>
        <Inicio v-if="seccion === 'inicio'" />
        <Ficha v-else-if="seccion === 'ficha'" />
        <Resultados v-else-if="seccion === 'resultados'" />
        <Recetas v-else-if="seccion === 'recetas'" />
        <Clinicas v-else-if="seccion === 'clinicas'" />
        <Historia v-else-if="seccion === 'historia'" />
        <Permisos v-else-if="seccion === 'permisos'" />
        <Novedades v-else-if="seccion === 'novedades'" />
        <Red v-else-if="seccion === 'red'" />
        <Accesos v-else-if="seccion === 'accesos'" />
        <Chat v-else-if="seccion === 'chat'" />
        <Teleconsultas v-else-if="seccion === 'teleconsultas'" />
        <Solicitudes v-else-if="seccion === 'solicitudes'" />
        <Membresia v-else-if="seccion === 'membresia'" />
        <ModuloEnMigracion v-else :nombre="TITULOS[seccion]" />
      </template>
    </main>

    <nav class="nav">
      <button
        v-for="n in NAV"
        :key="n.seccion"
        :class="{ on: seccion === n.seccion }"
        @click="ir(n.seccion)"
      >
        <Icon :name="n.icono" />
        {{ n.texto }}
        <span v-if="n.seccion === 'chat' && puntoChat > 0" class="punto" :class="{ latido: latidoChat }">{{ puntoChat > 99 ? '99+' : puntoChat }}</span>
      </button>
    </nav>
  </div>

  <HojaCuenta />
  <DescargaOverlay />
  <PerfilMedicoOverlay />
  <ModalPago />
  <VideollamadaOverlay />
  <NotifyHost />

  <div id="papel"></div>
</template>
