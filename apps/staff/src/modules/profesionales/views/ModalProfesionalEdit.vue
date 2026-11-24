<script setup lang="ts">
/**
 * Igual a `openProfessionalEdit(id)`/`saveProfessional(id)`/
 * `deleteProfessional(id)` de index.html:3599-3654 y :4323-4377. El botón X
 * del modal (y el backdrop/Escape) vuelven a la lista, igual que el original
 * (`onclick="openProfessionals()"` en el close-x) — no cierran todo el
 * flujo, por eso están atados a `volverALista()` y no a `cerrar()`.
 */
import { computed, reactive, ref, watch } from 'vue'
import { Modal, useNotify } from '@redmedica/ui-kit'
import { can } from '../../../core/roleAccess'
import { useEstadoStaff } from '../../../core/estado'
import * as api from '../api'
import { useProfesionales } from '../composables/useProfesionales'
import { usePublicaciones } from '../composables/usePublicaciones'
import BloquePerfilPublico from '../components/BloquePerfilPublico.vue'
import BloqueSedes from '../components/BloqueSedes.vue'
import BloqueDirectorio from '../components/BloqueDirectorio.vue'
import BloqueMembresia from '../components/BloqueMembresia.vue'
import BloquePlanRed from '../components/BloquePlanRed.vue'
import type { Json } from '@redmedica/supabase-types'
import type { PerfilPublicoForm } from '../types'
import { limpiarExperiencia, limpiarFormacion, separarIdiomas } from '../perfilPublico'
import NotaAyuda from '../../../components/NotaAyuda.vue'

const { abierta, vista, profActualId, professionals, especialidades, estadosVe, volverALista, eliminar, cargarProfesionales } =
  useProfesionales()
const { abrir: abrirPublicaciones } = usePublicaciones()
const { orgId } = useEstadoStaff()
const { toast } = useNotify()

const professional = computed(() => professionals.value.find((p) => p.id === profActualId.value) || null)

const DURACIONES = [10, 15, 20, 30, 40, 45, 60]

const nombre = ref('')
const especialidad = ref('')
const matricula = ref('')
const telefono = ref('')
const color = ref('#0f4d3d')
const slotMinutes = ref(15)

const perfil = reactive<PerfilPublicoForm>({
  enDirectorio: false,
  reservableApi: true,
  telemedicine: false,
  estado: '',
  bio: '',
  aniosExperiencia: '',
  registroPublico: '',
  precioConsulta: '',
  moneda: 'USD',
  city: '',
  idiomas: '',
  formacion: [],
  experiencia: [],
})

/**
 * Este componente vive montado toda la sesión (igual que `ModalUsuarios`) —
 * a diferencia de `BloqueSedes`/`BloquePerfilPublico`, que se desmontan y
 * remontan solos con el `v-if` interno de `Modal`, acá hace falta repoblar
 * el formulario a mano cada vez que cambia `profActualId`, igual que
 * `openProfessionalEdit(id)` reconstruye el formulario en cada llamada.
 */
watch(profActualId, (id) => {
  if (!id) return
  const pr = professionals.value.find((x) => x.id === id)
  if (!pr) return
  nombre.value = pr.name || ''
  especialidad.value = pr.specialty || ''
  matricula.value = pr.license || ''
  telefono.value = pr.phone || ''
  color.value = pr.color || '#0f4d3d'
  slotMinutes.value = pr.slot_minutes || 15
  perfil.enDirectorio = pr.en_directorio || false
  perfil.reservableApi = pr.reservable_api ?? true
  perfil.telemedicine = pr.telemedicine || false
  perfil.estado = pr.estado || ''
  perfil.bio = pr.bio || ''
  perfil.aniosExperiencia = pr.anios_experiencia != null ? String(pr.anios_experiencia) : ''
  perfil.registroPublico = pr.registro_publico || ''
  perfil.precioConsulta = pr.precio_consulta != null ? String(pr.precio_consulta) : ''
  perfil.moneda = pr.moneda || 'USD'
  perfil.city = pr.city || ''
  perfil.idiomas = (pr.idiomas || []).join(', ')
  perfil.formacion = (pr.formacion || []).map((f) => ({ ...f }))
  perfil.experiencia = (pr.experiencia || []).map((x) => ({ ...x }))
})

const sedesComp = ref<InstanceType<typeof BloqueSedes> | null>(null)
const guardando = ref(false)

const notaEspecialidad = computed((): { texto: string; esAdvertencia: boolean } => {
  const x = especialidades.value.find((c) => c.nombre === especialidad.value)
  if (!x) return { texto: '', esAdvertencia: false }
  if (x.telemedicina) return { texto: x.nota_tele || 'Se puede atender por videollamada.', esAdvertencia: false }
  return {
    texto: `Esta especialidad no se atiende por videollamada. ${x.nota_tele || ''} No va a aparecer en el buscador de la app.`,
    esAdvertencia: true,
  }
})

function num(v: string): number | null {
  const n = parseFloat(v)
  return isNaN(n) ? null : n
}

async function guardar(): Promise<void> {
  if (!professional.value) return
  const name = nombre.value.trim()
  if (!name) {
    toast('El nombre no puede quedar vacío', 'err')
    return
  }
  guardando.value = true
  const formacionValida = limpiarFormacion(perfil.formacion)
  const idiomas = separarIdiomas(perfil.idiomas)

  const cambios = {
    name,
    specialty: especialidad.value.trim() || null,
    license: matricula.value.trim() || null,
    phone: telefono.value.trim() || null,
    color: color.value,
    slot_minutes: slotMinutes.value,
    en_directorio: perfil.enDirectorio,
    reservable_api: perfil.reservableApi,
    telemedicine: perfil.telemedicine,
    estado: perfil.estado || null,
    bio: perfil.bio.trim() || null,
    anios_experiencia: parseInt(perfil.aniosExperiencia, 10) || null,
    registro_publico: perfil.registroPublico.trim() || null,
    precio_consulta: num(perfil.precioConsulta),
    moneda: perfil.moneda,
    city: perfil.city.trim() || null,
    idiomas: idiomas.length ? idiomas : null,
    formacion: formacionValida as unknown as Json,
    experiencia: limpiarExperiencia(perfil.experiencia) as unknown as Json,
  }

  try {
    await api.guardarProfesional(professional.value.id, cambios)
    await sedesComp.value?.guardar()
  } catch (e) {
    guardando.value = false
    toast('No se guardó: ' + (e instanceof Error ? e.message : 'error'), 'err')
    return
  }
  guardando.value = false
  await cargarProfesionales()
  volverALista()
  toast('Profesional actualizado', 'ok')
}

async function onEliminar(): Promise<void> {
  if (!professional.value) return
  if (!confirm('¿Eliminar este profesional? Se eliminarán también sus citas.')) return
  try {
    await eliminar(professional.value.id)
  } catch (e) {
    toast('No se pudo eliminar (¿tiene citas?): ' + (e instanceof Error ? e.message : ''), 'err')
    return
  }
  volverALista()
  toast('Profesional eliminado', 'ok')
}

function onRecargar(): void {
  void cargarProfesionales()
}

function abrirPublicacionesDeEste(): void {
  if (!professional.value) return
  abrirPublicaciones(professional.value.id, professional.value.name)
}
</script>

<template>
  <Modal :open="abierta && vista === 'editar' && !!professional" title="Editar profesional" @update:open="volverALista">
    <template v-if="professional">
      <div class="field"><label>Nombre</label><input v-model="nombre" /></div>
      <div class="row-2">
        <div class="field">
          <label>Especialidad</label>
          <select v-model="especialidad">
            <option value="">— Elegir —</option>
            <option
              v-if="especialidad && !especialidades.some((e) => e.nombre === especialidad)"
              :value="especialidad"
            >
              {{ especialidad }} (fuera del catálogo)
            </option>
            <option v-for="e in especialidades" :key="e.nombre" :value="e.nombre">
              {{ e.telemedicina ? '' : '· ' }}{{ e.nombre }}{{ e.telemedicina ? '' : ' (no aplica telemedicina)' }}
            </option>
          </select>
          <div class="u-fs-12 u-mt-4" :style="{ color: notaEspecialidad.esAdvertencia ? 'var(--danger)' : 'var(--ink-soft)' }">
            <b v-if="notaEspecialidad.esAdvertencia">{{ notaEspecialidad.texto }}</b>
            <template v-else>{{ notaEspecialidad.texto }}</template>
          </div>
        </div>
        <div class="field"><label>Matrícula / MPPS</label><input v-model="matricula" /></div>
      </div>
      <div class="row-2">
        <div class="field"><label>Teléfono</label><input v-model="telefono" /></div>
        <div class="field"><label>Color en la agenda</label><input v-model="color" type="color" class="pe-color" /></div>
      </div>
      <div class="field">
        <label>⏱️ Duración de cita en la agenda</label>
        <select v-model.number="slotMinutes">
          <option v-for="m in DURACIONES" :key="m" :value="m">{{ m }} minutos</option>
        </select>
        <div class="u-fs-12 u-suave u-mt-4">
          Ej: médico general 15 min, psiquiatra 30 min. Esto define cuánto dura cada cita de este profesional.
        </div>
      </div>
      <NotaAyuda>La matrícula y el teléfono aparecen en el encabezado de las recetas y órdenes que emita este profesional.</NotaAyuda>

      <div class="section-label u-mt-22">Perfil que ven los pacientes</div>
      <BloquePerfilPublico
        :prof-id="professional.id"
        :org-id="orgId || ''"
        :foto-url="professional.foto_url"
        :galeria="professional.galeria || []"
        :estados-ve="estadosVe"
        v-model:form="perfil"
        @recargar="onRecargar"
      >
        <template #sedes>
          <BloqueSedes ref="sedesComp" :prof-id="professional.id" :org-id="orgId || ''" />
        </template>
      </BloquePerfilPublico>

      <div class="section-label u-mt-22">Membresía RedMédica</div>
      <BloqueMembresia :key="'m' + professional.id" :prof-id="professional.id" />

      <div class="section-label u-mt-22">Directorio público</div>
      <BloqueDirectorio :key="professional.id" :prof-id="professional.id" />

      <div class="section-label u-mt-22">Publicaciones</div>
      <NotaAyuda class="u-m-0 u-fs-125">
        Lo que este profesional escribe para los pacientes. Sale en Novedades, dentro de la app, firmado con su nombre y su registro.
      </NotaAyuda>
      <button class="btn pe-btn-pub" @click="abrirPublicacionesDeEste">Escribir o revisar publicaciones</button>

      <div class="section-label u-mt-22">Plan de la red</div>
      <BloquePlanRed :key="professional.id" :professional="professional" @recargar="onRecargar" />
    </template>

    <template #footer>
      <button v-if="professional && can('eliminarAdmin')" class="btn btn-danger" @click="onEliminar">Eliminar</button>
      <div class="spacer"></div>
      <button class="btn btn-ghost" @click="volverALista">Volver</button>
      <button class="btn btn-primary" :disabled="guardando" @click="guardar">Guardar</button>
    </template>
  </Modal>
</template>

<style scoped>
/* (0,2,0) le gana a `.field input` (0,1,1), que fija alto y padding. */
.pe-color{height:40px;padding:4px}
.pe-btn-pub{margin-top:9px}
</style>
