<script setup lang="ts">
/**
 * Igual a `pintarPerfilPublico()` de index.html:3664-3772: lo que ve un
 * paciente que no conoce al profesional. Foto y galería se guardan al
 * instante (no esperan al botón Guardar del modal padre, mismo motivo que el
 * original: si dependiera de Guardar, el médico vería la miniatura, cerraría
 * el modal, y el archivo no estaría en ningún lado). Bio/estudios/sedes/etc.
 * sí quedan en memoria y se guardan con el resto del perfil.
 */
import { Icon, useNotify } from '@redmedica/ui-kit'
import * as api from '../api'
import type { EstadoVE, MediaItem, PerfilPublicoForm } from '../types'
import NotaAyuda from '../../../components/NotaAyuda.vue'
import EditorFormacion from './EditorFormacion.vue'
import EditorExperiencia from './EditorExperiencia.vue'

const props = defineProps<{
  profId: string
  orgId: string
  fotoUrl: string | null
  galeria: MediaItem[]
  estadosVe: EstadoVE[]
}>()

/**
 * `defineModel` en vez de recibir `form` como prop normal: el objeto se
 * edita campo a campo desde acá (bio, estudios, idiomas...) y `eslint-plugin-vue`
 * prohíbe mutar props directamente (`vue/no-mutating-props`) — con
 * `defineModel` el padre pasa el mismo objeto reactivo y las mutaciones acá
 * lo actualizan ahí sin necesidad de emitir un evento por cada campo.
 */
const form = defineModel<PerfilPublicoForm>('form', { required: true })

const emit = defineEmits<{ recargar: [] }>()

const { toast } = useNotify()

async function onFotoChange(e: Event): Promise<void> {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  try {
    await api.subirFotoProfesional(props.orgId, props.profId, file)
    toast('Foto guardada', 'ok')
    emit('recargar')
  } catch (err) {
    toast(err instanceof Error ? err.message : 'No se pudo subir', 'err')
  } finally {
    ;(e.target as HTMLInputElement).value = ''
  }
}

async function quitarFoto(): Promise<void> {
  if (!confirm('¿Quitar la foto del perfil público?')) return
  try {
    await api.quitarFotoProfesional(props.profId)
    toast('Foto quitada', 'ok')
    emit('recargar')
  } catch (err) {
    toast(err instanceof Error ? err.message : 'No se pudo quitar', 'err')
  }
}

async function onGaleriaChange(e: Event): Promise<void> {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  try {
    await api.subirAGaleria(props.orgId, props.profId, file, props.galeria)
    emit('recargar')
  } catch (err) {
    toast(err instanceof Error ? err.message : 'No se pudo subir', 'err')
  } finally {
    ;(e.target as HTMLInputElement).value = ''
  }
}

async function quitarDeGaleria(i: number): Promise<void> {
  if (!confirm('¿Quitar este archivo del perfil público?')) return
  try {
    await api.quitarDeGaleria(props.profId, props.galeria, i)
    emit('recargar')
  } catch (err) {
    toast(err instanceof Error ? err.message : 'No se pudo quitar', 'err')
  }
}

</script>

<template>
  <div>
    <NotaAyuda class="perf-nota">
      Esto es lo que ve un paciente que <b>todavía no lo conoce</b>: en el buscador de la app y en el directorio público. Sin foto ni
      biografía el perfil se ve vacío y el médico no califica para aparecer destacado.
    </NotaAyuda>

    <label class="check-row u-mb-12">
      <input v-model="form.enDirectorio" type="checkbox" />
      <span
        ><b>Mostrarlo en el directorio público</b><br /><span class="u-fs-12 u-suave"
          >Si está apagado, no aparece para nadie fuera de esta clínica.</span
        ></span
      >
    </label>
    <label v-if="form.enDirectorio" class="check-row u-mb-12">
      <input v-model="form.reservableApi" type="checkbox" />
      <span
        ><b>Permitir reservas desde sistemas externos (API)</b><br /><span class="u-fs-12 u-suave"
          >Webs, chatbots o aseguradoras autorizadas por RedMédica pueden ver su disponibilidad y reservarle horas. Las citas llegan a esta agenda.</span
        ></span
      >
    </label>

    <div class="perf-foto-fila">
      <div class="foto-prof">
        <img v-if="fotoUrl" :src="fotoUrl" alt="" />
        <span v-else>Sin foto</span>
      </div>
      <div class="perf-foto-datos">
        <div class="field u-mb-8">
          <label>Foto del profesional</label>
          <input type="file" accept="image/jpeg,image/png,image/webp" @change="onFotoChange" />
        </div>
        <div class="u-fs-12 u-suave">
          Cara visible, de frente, con buena luz. Máximo 3 MB. Se recorta en círculo, así que dejá aire alrededor de la cabeza.
        </div>
        <button v-if="fotoUrl" class="btn btn-ghost perf-quitar-foto" @click="quitarFoto">
          Quitar foto
        </button>
      </div>
    </div>

    <div class="field">
      <label>Biografía</label>
      <textarea
        v-model="form.bio"
        rows="4"
        maxlength="900"
        placeholder="Quién es, qué atiende y cómo trabaja. En primera persona o en tercera, pero corto."
      ></textarea>
      <div class="u-fs-12 u-suave u-mt-4">
        Dos o tres frases alcanzan. Lo que el paciente quiere saber es qué problemas resuelve.
      </div>
    </div>

    <div class="row-2">
      <div class="field"><label>Años de experiencia</label><input v-model="form.aniosExperiencia" type="number" min="0" max="70" /></div>
      <div class="field">
        <label>Registro público (MPPS/colegio)</label>
        <input v-model="form.registroPublico" placeholder="El que el paciente puede verificar" />
      </div>
    </div>

    <div class="row-2">
      <div class="field"><label>Precio de la consulta</label><input v-model="form.precioConsulta" type="number" step="0.01" min="0" /></div>
      <div class="field">
        <label>Moneda</label>
        <select v-model="form.moneda">
          <option value="USD">Dólares</option>
          <option value="VES">Bolívares</option>
        </select>
      </div>
    </div>

    <div class="row-2">
      <div class="field">
        <label>Estado</label>
        <select v-model="form.estado">
          <option value="">— Elegir —</option>
          <option v-for="e in estadosVe" :key="e.codigo" :value="e.codigo">{{ e.nombre }}</option>
        </select>
      </div>
      <div class="field"><label>Ciudad donde atiende</label><input v-model="form.city" placeholder="Caracas" /></div>
    </div>
    <div class="field"><label>Idiomas (separados por coma)</label><input v-model="form.idiomas" placeholder="Español, Inglés" /></div>

    <label class="check-row perf-check-video">
      <input v-model="form.telemedicine" type="checkbox" />
      <span>Atiende por videollamada</span>
    </label>

    <EditorFormacion v-model="form.formacion" />
    <EditorExperiencia v-model="form.experiencia" />

    <div class="section-label u-mt-22">Galería del consultorio</div>
    <div class="perf-seccion-sub">
      Fotos o un video corto del consultorio o del equipo. Lo ve el paciente en el perfil, antes de decidir si viene. Máximo 25 MB por
      archivo.
    </div>
    <div>
      <div v-if="!galeria.length" class="u-fs-125 u-suave">Sin fotos todavía.</div>
      <div v-else class="gal-grid">
        <div v-for="(m, i) in galeria" :key="m.ruta" class="gal-item">
          <video v-if="m.tipo === 'video'" :src="m.url" preload="metadata" muted></video>
          <img v-else :src="m.url" alt="" />
          <button class="gal-x" title="Quitar" @click="quitarDeGaleria(i)"><Icon name="cerrar" /></button>
        </div>
      </div>
    </div>
    <div class="field u-mt-8">
      <input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" @change="onGaleriaChange" />
    </div>

    <div class="section-label u-mt-22">Dónde atiende</div>
    <div class="perf-seccion-sub">
      Los consultorios donde recibe pacientes. El paciente los ve como pestañas —Dirección 1, Dirección 2— con el mapa y el precio de
      cada uno. <b>Son informativas:</b> por la app solo se reserva la teleconsulta; las presenciales se piden llamando.
    </div>
    <slot name="sedes" />
  </div>
</template>

<style scoped>
.perf-nota{margin:0 0 12px}
.perf-foto-fila{display:flex;gap:14px;align-items:flex-start;margin-bottom:14px}
.perf-foto-datos{flex:1;min-width:0}
.perf-quitar-foto{margin-top:8px;padding:4px 10px;font-size:12px}
.perf-check-video{margin:4px 0 14px}
.perf-seccion-sub{font-size:12px;color:var(--ink-soft);margin:-4px 0 8px}
</style>
