import { computed, reactive, ref } from 'vue'
import * as api from '../api'
import { useAgenda } from './useAgenda'
import { useProfesionales } from '../../profesionales/composables/useProfesionales'
import { BLOQ_TIPO, DOW_NOMBRE } from '../constants'
import { ymd } from '../fechaCalendario'
import type { TipoBloqueo } from '../types'

/** Orden de despliegue de los días — igual al `[1,2,3,4,5,6,0]` de index.html:3326 (arranca lunes, termina domingo). */
const ORDEN_DIAS = [1, 2, 3, 4, 5, 6, 0]

interface FilaHorario {
  dow: number
  on: boolean
  desde: string
  hasta: string
  box: string
}

/**
 * "Horario de atención y bloqueos" — igual a `abrirHorarios()`/
 * `cargarHorarioDe()`/`guardarHorario()`/`agregarBloqueo()`/`quitarBloqueo()`
 * de index.html:3300-3411. `horarios`/`bloqueos` en sí (todos los
 * profesionales, para pintar la grilla) siguen viviendo en `useAgenda()` —
 * acá solo el estado propio del modal: qué profesional está elegido y el
 * formulario editable de sus 7 días + su bloqueo nuevo.
 */
const abierta = ref(false)
const profId = ref('')
const filas = ref<FilaHorario[]>([])
const guardando = ref(false)
const error = ref<string | null>(null)

const hoy = ymd(new Date())
const nuevoBloqueo = reactive({
  desde: hoy + 'T09:00',
  hasta: hoy + 'T13:00',
  tipo: 'vacaciones' as TipoBloqueo | string,
  motivo: '',
  todaLaClinica: false,
})

export function useHorarios() {
  function construirFilas(profesionalId: string): FilaHorario[] {
    const { horarios } = useAgenda()
    const mios = horarios.value.filter((h) => h.professional_id === profesionalId)
    return ORDEN_DIAS.map((d) => {
      const t = mios.find((h) => h.dow === d)
      return { dow: d, on: !!t, desde: t?.desde || '08:00', hasta: t?.hasta || '17:00', box: t?.box || '' }
    })
  }

  function seleccionarProf(id: string): void {
    profId.value = id
    filas.value = construirFilas(id)
  }

  function abrir(): void {
    const { professionals } = useProfesionales()
    profId.value = professionals.value[0]?.id || ''
    filas.value = profId.value ? construirFilas(profId.value) : []
    error.value = null
    abierta.value = true
  }

  function cerrar(): void {
    abierta.value = false
  }

  const bloqueosDelProf = computed(() => {
    const { bloqueos } = useAgenda()
    return bloqueos.value.filter((b) => b.professional_id === profId.value || b.professional_id === null)
  })

  async function guardar(): Promise<boolean> {
    error.value = null
    const tramos: Array<{ dow: number; desde: string; hasta: string; box: string }> = []
    for (const f of filas.value) {
      if (!f.on) continue
      if (!f.desde || !f.hasta) continue
      if (f.hasta <= f.desde) {
        error.value = DOW_NOMBRE[f.dow] + ': la hora de término tiene que ser posterior.'
        return false
      }
      tramos.push({ dow: f.dow, desde: f.desde, hasta: f.hasta, box: f.box.trim() })
    }
    guardando.value = true
    const r = await api.guardarHorario(profId.value, tramos)
    guardando.value = false
    if (r.ok === false) {
      error.value = r.error || 'No se pudo guardar'
      return false
    }
    const { cargarContextoAgenda } = useAgenda()
    await cargarContextoAgenda()
    seleccionarProf(profId.value)
    return true
  }

  /** Igual a `agregarBloqueo()` de index.html:3387-3400. Devuelve el aviso (si lo hay) para que el componente lo muestre como toast/alert, igual que el original. */
  async function agregarBloqueo(): Promise<{ ok: boolean; error?: string; aviso?: string }> {
    if (!nuevoBloqueo.desde || !nuevoBloqueo.hasta) return { ok: false, error: 'Poné desde y hasta.' }
    if (nuevoBloqueo.hasta <= nuevoBloqueo.desde) return { ok: false, error: 'El fin tiene que ser posterior al inicio.' }
    const r = await api.agregarBloqueo({
      professionalId: nuevoBloqueo.todaLaClinica ? null : profId.value,
      desde: new Date(nuevoBloqueo.desde).toISOString(),
      hasta: new Date(nuevoBloqueo.hasta).toISOString(),
      tipo: nuevoBloqueo.tipo,
      motivo: nuevoBloqueo.motivo.trim() || null,
    })
    if (r.ok === false) return { ok: false, error: r.error }
    nuevoBloqueo.desde = hoy + 'T09:00'
    nuevoBloqueo.hasta = hoy + 'T13:00'
    nuevoBloqueo.tipo = 'vacaciones'
    nuevoBloqueo.motivo = ''
    nuevoBloqueo.todaLaClinica = false
    const { cargarContextoAgenda } = useAgenda()
    await cargarContextoAgenda()
    seleccionarProf(profId.value)
    return { ok: true, aviso: r.aviso }
  }

  async function quitarBloqueo(id: string): Promise<{ ok: boolean; error?: string }> {
    if (!confirm('¿Quitar este bloqueo? El horario vuelve a quedar disponible.')) return { ok: false }
    const r = await api.quitarBloqueo(id)
    if (r.ok === false) return { ok: false, error: r.error }
    const { cargarContextoAgenda } = useAgenda()
    await cargarContextoAgenda()
    seleccionarProf(profId.value)
    return { ok: true }
  }

  return {
    abierta,
    profId,
    filas,
    guardando,
    error,
    bloqueosDelProf,
    nuevoBloqueo,
    BLOQ_TIPO,
    DOW_NOMBRE,
    abrir,
    cerrar,
    seleccionarProf,
    guardar,
    agregarBloqueo,
    quitarBloqueo,
  }
}
