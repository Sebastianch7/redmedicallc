<script setup lang="ts">
/**
 * Igual a `openPublicaciones(profId)` de index.html:3786-3931. "Volver al
 * perfil" y el X del modal cierran esto y no todo el flujo — el modal de
 * edición sigue montado debajo (`vista==='editar'` no cambia).
 *
 * Corrige un bug real del original: el botón × de un archivo recién subido
 * (antes de publicar) hacía `PUB_MEDIA.splice(i,1)` y disparaba un evento
 * `'render'` sin ningún listener (index.html:3851) — la miniatura quedaba
 * visible aunque ya no estuviera en el array. Acá, al ser reactivo, sacarla
 * del array la saca también de la vista.
 */
import { ref } from 'vue'
import { Icon, Modal, useNotify } from '@redmedica/ui-kit'
import { fmtDateTime } from '@redmedica/date-utils'
import { PUB_ESTADO } from '../types'
import type { EstadoPublicacion, Publicacion } from '../types'
import { usePublicaciones } from '../composables/usePublicaciones'

const {
  abierta,
  profNombre,
  cargando,
  publicando,
  error,
  lista,
  titulo,
  texto,
  media,
  subiendoMedia,
  mediaError,
  editando,
  cerrar,
  subirMedia,
  quitarMediaPendiente,
  guardar,
  empezarEdicion,
  cancelarEdicion,
  guardarEdicion,
  cambiarEstado,
  borrar,
} = usePublicaciones()
const { toast } = useNotify()

async function onFileChange(e: Event): Promise<void> {
  const file = (e.target as HTMLInputElement).files?.[0]
  ;(e.target as HTMLInputElement).value = ''
  if (!file) return
  await subirMedia(file)
}

async function onPublicar(estado: 'publicada' | 'borrador'): Promise<void> {
  const ok = await guardar(estado)
  if (ok) toast(estado === 'publicada' ? 'Publicado' : 'Guardado como borrador', 'ok')
}

const formulario = ref<HTMLElement | null>(null)

function onEditar(pub: Publicacion): void {
  empezarEdicion(pub)
  formulario.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

async function onGuardarEdicion(): Promise<void> {
  if (await guardarEdicion()) toast('Cambios guardados', 'ok')
}

async function onCambiarEstado(id: string, estado: EstadoPublicacion): Promise<void> {
  try {
    await cambiarEstado(id, estado)
    toast(estado === 'publicada' ? 'Publicado' : 'Ocultado', 'ok')
  } catch (e) {
    toast('No se pudo: ' + (e instanceof Error ? e.message : ''), 'err')
  }
}

async function onBorrar(id: string): Promise<void> {
  if (!confirm('¿Eliminar esta publicación? No se puede deshacer.')) return
  try {
    await borrar(id)
    toast('Publicación eliminada', 'ok')
  } catch (e) {
    toast('No se pudo eliminar: ' + (e instanceof Error ? e.message : ''), 'err')
  }
}
</script>

<template>
  <Modal :open="abierta" variant="dialog" size="lg" :title="`Publicaciones de ${profNombre}`" @update:open="cerrar">
    <div class="note note-warn u-fs-125">
      Esto lo lee gente sin formación médica, y puede tomar decisiones con lo que escribas. Sale firmado con tu nombre y tu registro
      público. <b>No publiques indicaciones para un paciente concreto</b> — para eso está el chat de la consulta.
    </div>

    <div ref="formulario"></div>
    <div v-if="editando" class="note u-fs-125 u-fila u-gap-8">
      <span class="u-flex-1">
        Estás editando <b>{{ editando.titulo || 'una publicación sin título' }}</b>. Mantiene su estado y su fecha; los cambios se
        ven apenas guardás.
      </span>
    </div>

    <div class="field"><label>Título</label><input v-model="titulo" maxlength="120" placeholder="Qué significan de verdad tus números de presión" /></div>
    <div class="field">
      <label>Texto</label>
      <textarea v-model="texto" rows="6" maxlength="2500" placeholder="Escribí como le hablarías a un paciente en el consultorio, sin tecnicismos."></textarea>
      <div class="u-fs-12 u-suave u-mt-4">
        Mínimo 20 caracteres. Lo que mejor funciona: una idea concreta que la gente pueda usar, no un resumen de manual.
      </div>
    </div>

    <div class="field">
      <label>Fotos o video (opcional)</label>
      <input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" :disabled="subiendoMedia" @change="onFileChange" />
      <div v-if="media.length" class="gal-grid u-mt-8">
        <div v-for="(m, i) in media" :key="m.ruta" class="gal-item">
          <video v-if="m.tipo === 'video'" :src="m.url" preload="metadata" muted></video>
          <img v-else :src="m.url" alt="" />
          <button class="gal-x" @click="quitarMediaPendiente(i)"><Icon name="cerrar" /></button>
        </div>
      </div>
      <div v-if="mediaError" class="u-fs-125 u-mt-6 u-peligro">{{ mediaError }}</div>
      <div v-else-if="subiendoMedia" class="u-fs-125 u-mt-6">Subiendo…</div>
    </div>

    <div v-if="error" class="note note-err">{{ error }}</div>
    <div v-if="editando" class="u-flex u-gap-8 u-wrap">
      <button class="btn btn-primary" :disabled="publicando || subiendoMedia" @click="onGuardarEdicion">Guardar cambios</button>
      <button class="btn" :disabled="publicando" @click="cancelarEdicion">Cancelar edición</button>
    </div>
    <div v-else class="u-flex u-gap-8 u-wrap">
      <button class="btn btn-primary" :disabled="publicando" @click="onPublicar('publicada')">Publicar</button>
      <button class="btn" :disabled="publicando" @click="onPublicar('borrador')">Guardar como borrador</button>
    </div>

    <div class="section-label pub-sec-publicadas">Publicadas</div>
    <div v-if="cargando" class="u-fs-13 u-suave">Cargando…</div>
    <div v-else-if="!lista.length" class="u-fs-13 u-suave">Todavía no publicó nada.</div>
    <div
      v-for="pub in lista"
      v-else
      :key="pub.id"
      class="pub-row"
      :style="editando?.id === pub.id ? 'border-color: var(--primary)' : undefined"
    >
      <div v-if="pub.media.length" class="pub-mini">
        <video v-if="pub.media[0].tipo === 'video'" :src="pub.media[0].url" preload="metadata" muted class="pub-mini-media"></video>
        <img v-else :src="pub.media[0].url" alt="" class="pub-mini-media" />
      </div>
      <div class="pub-txt">
        <h4 v-if="pub.titulo">{{ pub.titulo }}</h4>
        <p>{{ pub.texto }}</p>
        <div class="pub-meta">
          <span class="pub-estado" :class="`pub-${pub.estado}`">{{ PUB_ESTADO[pub.estado] || pub.estado }}</span>
          {{ fmtDateTime(pub.publicada_at || pub.created_at) }}
        </div>
      </div>
      <div class="pub-acciones">
        <button class="btn btn-quick" :disabled="editando?.id === pub.id" @click="onEditar(pub)">Editar</button>
        <button
          class="btn btn-quick"
          @click="onCambiarEstado(pub.id, pub.estado === 'publicada' ? 'oculta' : 'publicada')"
        >
          {{ pub.estado === 'publicada' ? 'Ocultar' : 'Publicar' }}
        </button>
        <button class="btn btn-quick" @click="onBorrar(pub.id)">Eliminar</button>
      </div>
    </div>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn" @click="cerrar">Volver al perfil</button>
    </template>
  </Modal>
</template>

<style scoped>
.pub-sec-publicadas{margin-top:24px}
.pub-mini{width:56px;height:56px;flex:none;border-radius:8px;overflow:hidden;background:var(--surface-2)}
.pub-mini-media{width:100%;height:100%;object-fit:cover}
.pub-acciones{display:flex;flex-direction:column;gap:5px;flex:none}
</style>
