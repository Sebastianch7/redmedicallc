<script setup lang="ts">
/**
 * El médico edita su perfil público y escribe sus publicaciones desde su propia
 * sesión. Ver `useMiPerfilPublico.ts`. Lo que define la clínica (aparecer en
 * el directorio, precio, registro, sedes, videollamada) se muestra pero no se
 * edita acá: sigue en Profesionales.
 */
import { computed } from 'vue'
import { Icon, Modal, useNotify } from '@redmedica/ui-kit'
import { useEstadoStaff } from '../../../core/estado'
import { useMiPerfil } from '../../../core/useMiPerfil'
import { useMiPerfilPublico } from '../composables/useMiPerfilPublico'
import { usePublicaciones } from '../composables/usePublicaciones'
import { experienciaIncompleta } from '../perfilPublico'
import EditorFormacion from '../components/EditorFormacion.vue'
import EditorExperiencia from '../components/EditorExperiencia.vue'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { abierto, cargando, guardando, error, ficha, form, cerrar, guardar, subirFoto, quitarFoto, agregarAGaleria, quitarDeGaleria } =
  useMiPerfilPublico()
const { abrir: abrirPublicaciones } = usePublicaciones()
const { abrir: abrirMisDatos } = useMiPerfil()
const { myProfId } = useEstadoStaff()
const { toast } = useNotify()

const galeria = computed(() => ficha.value?.galeria || [])

async function conArchivo(e: Event, accion: (f: File) => Promise<void>, ok: string): Promise<void> {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    await accion(file)
    toast(ok, 'ok')
  } catch (err) {
    toast(err instanceof Error ? err.message : 'No se pudo subir', 'err')
  }
}

async function onQuitarFoto(): Promise<void> {
  if (!confirm('¿Quitar tu foto del perfil público?')) return
  try {
    await quitarFoto()
    toast('Foto quitada', 'ok')
  } catch (err) {
    toast(err instanceof Error ? err.message : 'No se pudo quitar', 'err')
  }
}

async function onQuitarDeGaleria(i: number): Promise<void> {
  if (!confirm('¿Quitar este archivo de tu perfil público?')) return
  try {
    await quitarDeGaleria(i)
  } catch (err) {
    toast(err instanceof Error ? err.message : 'No se pudo quitar', 'err')
  }
}

async function onGuardar(): Promise<void> {
  const incompletas = experienciaIncompleta(form.experiencia)
  if (incompletas && !confirm(`${incompletas === 1 ? 'Un cargo no tiene' : incompletas + ' cargos no tienen'} cargo y lugar, y no se va a guardar. ¿Seguir?`)) return
  const r = await guardar()
  if (!r.ok) return void toast(r.error || 'No se pudo guardar', 'err')
  toast('Perfil guardado', 'ok')
}

function onPublicaciones(): void {
  if (ficha.value) void abrirPublicaciones(ficha.value.id, ficha.value.name)
}

function onVincular(): void {
  cerrar()
  abrirMisDatos()
}
</script>

<template>
  <Modal :open="abierto" size="lg" title="Mi perfil público" @update:open="cerrar">
    <div v-if="cargando" class="list-empty">Cargando…</div>
    <div v-else-if="error" class="note note-err">{{ error }}</div>
    <template v-else-if="!myProfId || !ficha">
      <NotaAyuda>
        Tu cuenta todavía no está vinculada a tu ficha de profesional. Vinculala en <b>Mis datos profesionales</b> y volvé acá para
        armar tu perfil y publicar.
      </NotaAyuda>
      <button class="btn btn-primary u-mt-12" @click="onVincular">Ir a Mis datos profesionales</button>
    </template>
    <template v-else>
      <NotaAyuda class="mpp-nota">
        Esto es lo que ve un paciente que <b>todavía no te conoce</b>, en el directorio y en la app. Precio, sedes y si aparecés en el
        directorio los define la dirección de la clínica.
      </NotaAyuda>
      <div v-if="!ficha.en_directorio" class="note note-warn u-fs-125">
        Hoy tu perfil <b>no está publicado</b> en el directorio. Podés dejarlo listo; para que aparezca, pedíselo a la dirección.
      </div>

      <div class="mpp-pub">
        <div>
          <b>Publicaciones</b>
          <div class="u-fs-125 u-suave">Notas, fotos o videos cortos que salen en tu perfil y en el muro de la app.</div>
        </div>
        <button class="btn btn-primary" @click="onPublicaciones"><Icon name="megafono" :size="16" /> Escribir o revisar</button>
      </div>

      <div class="mpp-foto-fila">
        <div class="foto-prof">
          <img v-if="ficha.foto_url" :src="ficha.foto_url" alt="" />
          <span v-else>Sin foto</span>
        </div>
        <div class="mpp-foto-datos">
          <div class="field u-mb-8">
            <label>Tu foto</label>
            <input type="file" accept="image/jpeg,image/png,image/webp" @change="conArchivo($event, subirFoto, 'Foto guardada')" />
          </div>
          <div class="u-fs-12 u-suave">De frente, con buena luz. Máximo 3 MB. Se recorta en círculo.</div>
          <button v-if="ficha.foto_url" class="btn btn-ghost mpp-quitar-foto" @click="onQuitarFoto">
            Quitar foto
          </button>
        </div>
      </div>

      <div class="field">
        <label>Sobre mí</label>
        <textarea v-model="form.bio" rows="4" maxlength="900" placeholder="Qué atendés y cómo trabajás. Dos o tres frases alcanzan."></textarea>
      </div>
      <div class="row-2">
        <div class="field"><label>Años de experiencia</label><input v-model="form.aniosExperiencia" type="number" min="0" max="70" /></div>
        <div class="field"><label>Idiomas (separados por coma)</label><input v-model="form.idiomas" placeholder="Español, Inglés" /></div>
      </div>

      <EditorExperiencia v-model="form.experiencia" />
      <div class="u-mt-22"><EditorFormacion v-model="form.formacion" /></div>

      <div class="section-label u-mt-22">Galería</div>
      <div class="mpp-ayuda">Fotos o un video corto de tu consultorio o tu equipo. Máximo 25 MB por archivo.</div>
      <div v-if="!galeria.length" class="u-fs-125 u-suave">Sin fotos todavía.</div>
      <div v-else class="gal-grid">
        <div v-for="(m, i) in galeria" :key="m.ruta" class="gal-item">
          <video v-if="m.tipo === 'video'" :src="m.url" preload="metadata" muted></video>
          <img v-else :src="m.url" alt="" />
          <button class="gal-x" title="Quitar" aria-label="Quitar de la galería" @click="onQuitarDeGaleria(i)"><Icon name="cerrar" /></button>
        </div>
      </div>
      <div class="field u-mt-8">
        <input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" @change="conArchivo($event, agregarAGaleria, 'Agregado a la galería')" />
      </div>
    </template>

    <template #footer>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="cerrar">Cerrar</button>
      <button v-if="ficha && myProfId" class="btn btn-primary" :disabled="guardando" @click="onGuardar">Guardar</button>
    </template>
  </Modal>
</template>

<style scoped>
.mpp-nota{margin:0 0 12px}
.mpp-foto-fila{display:flex;gap:14px;align-items:flex-start;margin:16px 0 14px}
.mpp-foto-datos{flex:1;min-width:0}
.mpp-quitar-foto{margin-top:8px;padding:4px 10px;font-size:12px}
.mpp-ayuda{font-size:12px;color:var(--ink-soft);margin:-4px 0 8px}
.mpp-pub {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--primary-tint);
}
</style>
