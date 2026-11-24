<script setup lang="ts">
/** Igual a `recordarCita()` de index.html:4506-4564. */
import { useNotify, Modal } from '@redmedica/ui-kit'
import { useRecordarCita } from '../composables/useRecordarCita'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { abierta, texto, enviando, telefono, email, automaticoDisponible, cerrar, avisarEnApp, abrirWhatsapp, abrirCorreo, enviarWhatsappAutomatico } = useRecordarCita()
const { toast } = useNotify()

async function onAvisarEnApp(): Promise<void> {
  if (!texto.value.trim()) {
    toast('El mensaje está vacío', 'err')
    return
  }
  const ok = await avisarEnApp()
  toast(ok ? 'Aviso enviado a la app del paciente' : 'No se pudo enviar', ok ? 'ok' : 'err')
}

function onWhatsapp(): void {
  if (!abrirWhatsapp()) toast('El teléfono cargado no sirve para WhatsApp', 'err')
}

async function onWhatsappAutomatico(): Promise<void> {
  const ok = await enviarWhatsappAutomatico()
  toast(ok ? 'WhatsApp encolado — se envía solo en los próximos minutos' : 'El teléfono cargado no sirve para WhatsApp', ok ? 'ok' : 'err')
}
</script>

<template>
  <Modal :open="abierta" title="Recordarle la cita" footer-wrap @update:open="cerrar">
    <div class="field"><label>Mensaje</label><textarea v-model="texto" rows="4"></textarea></div>
    <NotaAyuda class="u-fs-12">
      El aviso en la app llega siempre y queda registrado. WhatsApp y correo abren la aplicación correspondiente para que lo mandes vos.
    </NotaAyuda>

    <template #footer>
      <!-- Dos grupos: si no entran en una línea, los canales quedan arriba y las acciones abajo a la derecha. -->
      <div class="u-flex u-gap-8 u-wrap">
        <button v-if="automaticoDisponible" class="btn" :disabled="!telefono || enviando" :title="telefono ? undefined : 'Sin teléfono cargado'" @click="onWhatsappAutomatico">
          Enviar WhatsApp automático
        </button>
        <button class="btn" :disabled="!telefono" :title="telefono ? undefined : 'Sin teléfono cargado'" @click="onWhatsapp">WhatsApp a mano</button>
        <button class="btn" :disabled="!email" :title="email ? undefined : 'Sin correo cargado'" @click="abrirCorreo">Correo</button>
      </div>
      <div class="rec-acciones">
        <button class="btn btn-ghost" @click="cerrar">Cancelar</button>
        <button class="btn btn-primary" :disabled="enviando" @click="onAvisarEnApp">Avisar en la app</button>
      </div>
    </template>
  </Modal>
</template>

<style scoped>
.rec-acciones{display:flex;gap:8px;margin-left:auto}
</style>
