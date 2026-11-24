<script setup lang="ts">
/**
 * Igual a `vistaChatBase()`/`cargarMedicos()`/`abrirChat()`/`pintarChat()`
 * de portal.html:1856-1947.
 *
 * **Bug encontrado en el original, corregido acá (mismo patrón que en los
 * módulos anteriores):** los 2 estados vacíos (sin médicos, sin mensajes)
 * arman el ícono en comillas simples sin interpolar — corregido para
 * mostrar el ícono real.
 */
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { fecha } from '@redmedica/date-utils'
import Icon from '../../../core/Icon.vue'
import { useEstadoPortal } from '../../../core/estado'
import { useMedicosChat } from '../composables/useMedicosChat'
import { useConversacion } from '../composables/useConversacion'
import { useChatAbierto } from '../../../core/chatAbierto'
import { usePerfilMedico } from '../../../core/perfilMedico'

const { controles } = useEstadoPortal()
const { cargando, error, medicos, cargar, pedirControl } = useMedicosChat()
const { nombreMedico, mensajes, cargando: cargandoChat, error: errorChat, enviando, mensajeEnvio, permiso, puedeEscribir, abrir, enviar } =
  useConversacion()

/** La línea de estado de la conversación sale del permiso que devuelve la base, no de adivinar acá. */
const estadoChat = computed(() => {
  const p = permiso.value
  if (!p?.puede) return 'Control cerrado · solo lectura'
  if (p.alcance === 'respuesta') return p.hasta ? `Tu médico te escribió · podés responder hasta el ${fecha(p.hasta)}` : 'Tu médico te escribió · podés responder'
  if (p.alcance === 'consulta') return 'Consulta por tu plan'
  return 'Control abierto'
})

const abiertos = computed(() => controles.value.filter((c) => c.estado === 'abierto'))
const textoChat = ref('')
const medicoAbierto = ref(false)

async function onAbrirChat(id: string, nombre: string): Promise<void> {
  medicoAbierto.value = true
  primeraVez = true
  await abrir(id, nombre)
}

async function onPedirControl(id: string, nombre: string): Promise<void> {
  const mensaje = await pedirControl(id, nombre)
  window.alert(mensaje)
}

async function onEnviar(): Promise<void> {
  const t = textoChat.value
  textoChat.value = ''
  await enviar(t)
}

onMounted(cargar)

/** El chat abre y se queda en el último mensaje, también cuando llega uno nuevo en vivo. */
const cajaChat = ref<HTMLElement | null>(null)
let primeraVez = true
watch(
  () => [mensajes.value.length, cargandoChat.value],
  async () => {
    await nextTick()
    if (!cajaChat.value) return
    // Al abrir, directo al final; cuando llega uno nuevo, se desliza.
    cajaChat.value.scrollTo({ top: cajaChat.value.scrollHeight, behavior: primeraVez ? 'auto' : 'smooth' })
    if (mensajes.value.length) primeraVez = false
  }
)

/** "Ver" en el aviso de mensaje nuevo: abre esa conversación. */
const { pendiente, tomarPendiente, medicoAbiertoId } = useChatAbierto()
/** Su perfil: experiencia, formación y lo que publica (también si no está en el directorio, porque te atendió). */
const { abrir: abrirPerfil } = usePerfilMedico()

/** Los contadores de las tarjetas se ponen al día cuando cambia el total (llegó un mensaje, se leyó una conversación). */
const { inicio } = useEstadoPortal()
watch(
  () => inicio.value?.mensajes_sin_leer,
  (n, antes) => {
    if (n !== antes) void cargar()
  }
)
watch(
  pendiente,
  (p) => {
    if (!p) return
    const x = tomarPendiente()
    if (x) {
      primeraVez = true
      void onAbrirChat(x.id, x.nombre)
    }
  },
  { immediate: true }
)
</script>

<template>
  <div v-if="abiertos.length" class="aviso ok">
    Tenés {{ abiertos.length === 1 ? 'un control abierto' : `${abiertos.length} controles abiertos` }}. Escribile a tu
    médico sobre esos resultados. Cuando él cierre el control, la conversación termina.
  </div>
  <div v-else class="aviso info">
    El chat se abre cuando llegan resultados de exámenes que tu médico pidió, y vos elegís revisarlos por chat. Es una
    conversación por cada control.
  </div>

  <!-- Desde 1024px la lista de médicos y la conversación van lado a lado. -->
  <div class="dos-col chat-cols">
    <div class="col">
      <div class="sec-tit">Mis médicos</div>
      <div class="card">
        <div v-if="cargando" class="cargando">Cargando…</div>
        <div v-else-if="error" class="aviso err">{{ error }}</div>
        <div v-else-if="!medicos.length" class="vacio"><span class="ic"><Icon name="chat" :size="30" /></span>Todavía no te atendió ningún médico en esta clínica.</div>
        <template v-else>
          <TransitionGroup name="tarjeta-chat" tag="div">
          <div v-for="m in medicos" :key="m.id" class="item tarjeta-chat" :class="{ 'con-nuevos': (m.sin_leer || 0) > 0, abierta: medicoAbierto && medicoAbiertoId === m.id }">
            <div class="cab">
              <strong>{{ m.nombre }}</strong><span class="et2">{{ m.especialidad || '' }}</span>
              <span v-if="(m.sin_leer || 0) > 0" class="nuevos" :aria-label="`${m.sin_leer} ${m.sin_leer === 1 ? 'mensaje nuevo' : 'mensajes nuevos'}`">
                {{ m.sin_leer! > 99 ? '99+' : m.sin_leer }} {{ m.sin_leer === 1 ? 'nuevo' : 'nuevos' }}
              </span>
            </div>
            <p>Última atención {{ fecha(m.ultima_atencion) }}</p>
            <div class="acciones">
              <button class="btn btn-sm" @click="onAbrirChat(m.id, m.nombre)"><Icon name="chat" :size="18" className="sm" /> Abrir chat</button>
              <button class="btn btn-fant btn-sm" @click="onPedirControl(m.id, m.nombre)"><Icon name="agenda" :size="18" className="sm" /> Pedir control</button>
              <button class="btn btn-fant btn-sm" @click="abrirPerfil(m.id)"><Icon name="persona" :size="18" className="sm" /> Ver perfil</button>
            </div>
          </div>
          </TransitionGroup>
        </template>
    </div>
    </div>

    <div v-if="medicoAbierto" class="col">
      <div class="sec-tit">Conversación</div>
      <div class="card">
        <h3><Icon name="chat" :size="18" className="sm" /> {{ nombreMedico }}</h3>

        <div v-if="cargandoChat" class="chat"><div class="cargando">Cargando…</div></div>
        <div v-else-if="errorChat" class="chat"><div class="aviso err">{{ errorChat }}</div></div>
        <div v-else ref="cajaChat" class="chat">
          <div :class="['chat-estado', puedeEscribir ? 'vivo' : '']"><i></i>{{ estadoChat }}</div>
          <template v-if="mensajes.length">
            <TransitionGroup name="burbuja">
            <div v-for="(m, i) in mensajes" :key="i" class="burb" :class="m.de === 'paciente' ? 'yo' : 'el'">
              {{ m.texto }}
              <span v-if="m.examen" class="examen"><Icon name="lab" :size="15" /> {{ m.examen }}</span>
              <small>{{ fecha(m.fecha, true) }}</small>
            </div>
            </TransitionGroup>
          </template>
          <div v-else class="vacio"><span class="ic"><Icon name="chat" :size="30" /></span>Todavía no hay mensajes.</div>
        </div>

        <form class="chat-envio" @submit.prevent="onEnviar">
          <input
            v-model="textoChat"
            :placeholder="puedeEscribir ? 'Escribí tu consulta…' : permiso?.motivo || 'Este control ya fue cerrado por tu médico.'"
            required
            maxlength="4000"
            :disabled="!puedeEscribir || enviando"
          />
          <button class="btn" type="submit" :disabled="!puedeEscribir || enviando">Enviar</button>
        </form>
        <div v-if="mensajeEnvio" class="aviso err mt-50">{{ mensajeEnvio }}</div>
      </div>
    </div>
    <div v-else class="col solo-escritorio">
      <div class="sec-tit">Conversación</div>
      <div class="card vacio"><span class="ic"><Icon name="chat" :size="30" /></span>Elegí un médico y tocá <b>Abrir chat</b> para ver la conversación.</div>
    </div>
  </div>
</template>
