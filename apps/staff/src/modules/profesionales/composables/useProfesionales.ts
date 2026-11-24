import { ref } from 'vue'
import { useEstadoStaff } from '../../../core/estado'
import * as api from '../api'
import type { Especialidad, EstadoVE, Professional } from '../types'

/**
 * Estado compartido de "está abierto el flujo de profesionales, y en qué
 * pantalla" — mismo motivo que `useUsuarios()`: un único punto de disparo
 * (el botón "Profesionales" de la barra superior) pero el estado vive fuera
 * del componente para que `editar(id)`/`volverALista()` puedan navegar entre
 * la lista y la edición sin desmontar todo el flujo.
 *
 * Igual a `openProfessionals()`/`openProfessionalEdit(id)`/`closeModal()` de
 * index.html:3546-3654: allí es un único `modal()` genérico que se
 * re-renderiza con contenido distinto; acá son dos vistas (`lista`/`editar`)
 * de un mismo estado.
 */
const abierta = ref(false)
const vista = ref<'lista' | 'editar'>('lista')
const cargando = ref(false)
const professionals = ref<Professional[]>([])
const especialidades = ref<Especialidad[]>([])
const estadosVe = ref<EstadoVE[]>([])
const profActualId = ref<string | null>(null)

let catalogosCargados = false

export function useProfesionales() {
  async function cargarProfesionales(): Promise<void> {
    professionals.value = await api.cargarProfesionales()
  }

  async function abrir(): Promise<void> {
    abierta.value = true
    vista.value = 'lista'
    cargando.value = true
    const tareas: Promise<void>[] = [cargarProfesionales()]
    if (!catalogosCargados) {
      tareas.push(
        api.cargarCatalogos().then((c) => {
          especialidades.value = c.especialidades
          estadosVe.value = c.estadosVe
          catalogosCargados = true
        })
      )
    }
    await Promise.all(tareas)
    cargando.value = false
  }

  function cerrar(): void {
    abierta.value = false
    vista.value = 'lista'
    profActualId.value = null
  }

  function editar(id: string): void {
    profActualId.value = id
    vista.value = 'editar'
  }

  function volverALista(): void {
    profActualId.value = null
    vista.value = 'lista'
  }

  async function agregar(datos: { name: string; specialty: string; license: string; phone: string; color: string }): Promise<void> {
    const { orgId } = useEstadoStaff()
    await api.agregarProfesional(orgId.value || '', datos)
    await cargarProfesionales()
  }

  async function eliminar(id: string): Promise<void> {
    await api.eliminarProfesional(id)
    await cargarProfesionales()
  }

  return {
    abierta,
    vista,
    cargando,
    professionals,
    especialidades,
    estadosVe,
    profActualId,
    abrir,
    cerrar,
    editar,
    volverALista,
    agregar,
    eliminar,
    cargarProfesionales,
  }
}
