import { ref } from 'vue'
import { useEstadoStaff } from '../../../core/estado'
import * as api from '../api'
import type { EstadoPublicacion, MediaItem, Publicacion } from '../types'

/**
 * Igual a `openPublicaciones(profId)`/cierre de index.html:3786-3829: se
 * abre sobre el modal de edición del profesional (que sigue montado debajo,
 * con `profActualId`/`vista==='editar'` sin cambiar) y al cerrar vuelve a él
 * — no es un flujo independiente, por eso el estado es un flag aparte en vez
 * de otra `vista` de `useProfesionales()`.
 */
const abierta = ref(false)
const profId = ref<string | null>(null)
const profNombre = ref('')
const cargando = ref(false)
const publicando = ref(false)
const error = ref<string | null>(null)
const lista = ref<Publicacion[]>([])
const titulo = ref('')
const texto = ref('')
const media = ref<MediaItem[]>([])
const subiendoMedia = ref(false)
const mediaError = ref<string | null>(null)
/** La publicación que se está corrigiendo; `null` = el formulario crea una nueva. */
const editando = ref<Publicacion | null>(null)

export function usePublicaciones() {
  async function cargarLista(): Promise<void> {
    if (!profId.value) return
    lista.value = await api.listarPublicaciones(profId.value)
  }

  function limpiarFormulario(): void {
    editando.value = null
    titulo.value = ''
    texto.value = ''
    media.value = []
    error.value = null
    mediaError.value = null
  }

  async function abrir(id: string, nombre: string): Promise<void> {
    profId.value = id
    profNombre.value = nombre
    abierta.value = true
    limpiarFormulario()
    cargando.value = true
    await cargarLista()
    cargando.value = false
  }

  function cerrar(): void {
    abierta.value = false
    limpiarFormulario()
  }

  function empezarEdicion(pub: Publicacion): void {
    editando.value = pub
    titulo.value = pub.titulo || ''
    texto.value = pub.texto
    media.value = [...pub.media]
    error.value = null
    mediaError.value = null
  }

  function cancelarEdicion(): void {
    limpiarFormulario()
  }

  async function subirMedia(file: File): Promise<void> {
    const { orgId } = useEstadoStaff()
    mediaError.value = null
    subiendoMedia.value = true
    try {
      const item = await api.subirMediaPublicacion(orgId.value || '', file)
      media.value = [...media.value, item]
    } catch (e) {
      mediaError.value = e instanceof Error ? e.message : 'No se pudo subir'
    } finally {
      subiendoMedia.value = false
    }
  }

  function quitarMediaPendiente(i: number): void {
    media.value = media.value.filter((_, idx) => idx !== i)
  }

  function validar(): boolean {
    error.value = null
    if (texto.value.trim().length < 20) {
      error.value = 'El texto tiene que decir algo: mínimo 20 caracteres.'
      return false
    }
    return true
  }

  async function guardar(estado: 'publicada' | 'borrador'): Promise<boolean> {
    if (!validar()) return false
    if (!profId.value) return false
    const { orgId } = useEstadoStaff()
    publicando.value = true
    try {
      await api.guardarPublicacion(orgId.value || '', profId.value, titulo.value.trim(), texto.value.trim(), media.value, estado)
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'No se pudo guardar'
      publicando.value = false
      return false
    }
    publicando.value = false
    titulo.value = ''
    texto.value = ''
    media.value = []
    await cargarLista()
    return true
  }

  async function guardarEdicion(): Promise<boolean> {
    const pub = editando.value
    if (!pub || !validar()) return false
    publicando.value = true
    try {
      await api.editarPublicacion(pub.id, titulo.value.trim(), texto.value.trim(), media.value, pub.media)
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'No se pudo guardar'
      publicando.value = false
      return false
    }
    publicando.value = false
    limpiarFormulario()
    await cargarLista()
    return true
  }

  async function cambiarEstado(id: string, estado: EstadoPublicacion): Promise<void> {
    await api.cambiarEstadoPub(id, estado)
    await cargarLista()
  }

  async function borrar(id: string): Promise<void> {
    await api.borrarPublicacion(id)
    if (editando.value?.id === id) limpiarFormulario()
    await cargarLista()
  }

  return {
    abierta,
    profId,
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
    abrir,
    cerrar,
    subirMedia,
    quitarMediaPendiente,
    guardar,
    empezarEdicion,
    cancelarEdicion,
    guardarEdicion,
    cambiarEstado,
    borrar,
  }
}
