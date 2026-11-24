import { reactive, ref } from 'vue'
import { useEstadoStaff } from '../../../core/estado'
import * as api from '../api'
import { limpiarExperiencia, limpiarFormacion, separarIdiomas } from '../perfilPublico'
import type { Experiencia, Formacion, MediaItem, Professional } from '../types'

/**
 * "Mi perfil público": lo que el propio médico edita de su perfil del
 * directorio, desde su sesión y sin pasar por la pantalla Profesionales (que
 * es de la dirección). Usa la ficha vinculada en "Mis datos profesionales".
 * Foto y galería se guardan al instante, igual que en `BloquePerfilPublico`;
 * el resto, con el botón Guardar.
 */
const abierto = ref(false)
const cargando = ref(false)
const guardando = ref(false)
const error = ref<string | null>(null)
const ficha = ref<Professional | null>(null)
const form = reactive({
  bio: '',
  aniosExperiencia: '',
  idiomas: '',
  formacion: [] as Formacion[],
  experiencia: [] as Experiencia[],
})

function llenar(p: Professional): void {
  form.bio = p.bio || ''
  form.aniosExperiencia = p.anios_experiencia != null ? String(p.anios_experiencia) : ''
  form.idiomas = (p.idiomas || []).join(', ')
  form.formacion = (p.formacion || []).map((f) => ({ ...f }))
  form.experiencia = (p.experiencia || []).map((x) => ({ ...x }))
}

export function useMiPerfilPublico() {
  async function recargarFicha(): Promise<void> {
    const { myProfId } = useEstadoStaff()
    ficha.value = myProfId.value ? await api.cargarProfesional(myProfId.value) : null
  }

  async function abrir(): Promise<void> {
    abierto.value = true
    error.value = null
    cargando.value = true
    try {
      await recargarFicha()
      if (ficha.value) llenar(ficha.value)
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'No se pudo cargar tu ficha'
    } finally {
      cargando.value = false
    }
  }

  function cerrar(): void {
    abierto.value = false
  }

  async function guardar(): Promise<{ ok: boolean; error?: string }> {
    const anios = form.aniosExperiencia.trim() === '' ? null : Number(form.aniosExperiencia)
    if (anios != null && (!Number.isInteger(anios) || anios < 0 || anios > 70)) {
      return { ok: false, error: 'Años de experiencia: un número entre 0 y 70.' }
    }
    guardando.value = true
    try {
      await api.guardarMiPerfilPublico({
        bio: form.bio.trim() || null,
        anios_experiencia: anios,
        idiomas: separarIdiomas(form.idiomas),
        formacion: limpiarFormacion(form.formacion),
        experiencia: limpiarExperiencia(form.experiencia),
      })
      await recargarFicha()
      if (ficha.value) llenar(ficha.value)
      return { ok: true }
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'No se pudo guardar' }
    } finally {
      guardando.value = false
    }
  }

  async function subirFoto(file: File): Promise<void> {
    const { orgId } = useEstadoStaff()
    if (!ficha.value) return
    const url = await api.subirArchivoFoto(orgId.value || '', ficha.value.id, file)
    await api.guardarMiPerfilPublico({ foto_url: url })
    await recargarFicha()
  }

  async function quitarFoto(): Promise<void> {
    await api.guardarMiPerfilPublico({ foto_url: null })
    await recargarFicha()
  }

  async function agregarAGaleria(file: File): Promise<void> {
    const { orgId } = useEstadoStaff()
    const item = await api.subirMediaPublicacion(orgId.value || '', file)
    const actual: MediaItem[] = ficha.value?.galeria || []
    await api.guardarMiPerfilPublico({ galeria: [...actual, item] })
    await recargarFicha()
  }

  async function quitarDeGaleria(i: number): Promise<void> {
    const actual: MediaItem[] = ficha.value?.galeria || []
    await api.guardarMiPerfilPublico({ galeria: actual.filter((_, idx) => idx !== i) })
    api.borrarArchivoGaleria(actual[i]?.ruta || '')
    await recargarFicha()
  }

  return { abierto, cargando, guardando, error, ficha, form, abrir, cerrar, guardar, subirFoto, quitarFoto, agregarAGaleria, quitarDeGaleria }
}
