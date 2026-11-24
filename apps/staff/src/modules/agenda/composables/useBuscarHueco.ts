import { computed, ref } from 'vue'
import * as api from '../api'
import { useAgenda } from './useAgenda'
import { ymd } from '../fechaCalendario'
import type { Hueco } from '../types'

/**
 * "¿Cuándo me lo puede ver?" — igual a `abrirHuecos()`/`buscarHuecos()`/
 * `tomarHueco()` de index.html:3204-3297. `prePaciente` del original nunca
 * se usa en la práctica (un único llamador, el botón de la barra, siempre
 * sin argumento) — no se portó ese parámetro muerto.
 */
const abierta = ref(false)
const profesionalId = ref('')
const desde = ref(ymd(new Date()))
const pacienteId = ref('')
const motivo = ref('')
const huecos = ref<Hueco[]>([])
const sinHorario = ref<string[]>([])
const buscando = ref(false)
const error = ref<string | null>(null)

export function useBuscarHueco() {
  function abrir(): void {
    const { filterProf } = useAgenda()
    profesionalId.value = filterProf.value || ''
    desde.value = ymd(new Date())
    pacienteId.value = ''
    motivo.value = ''
    huecos.value = []
    sinHorario.value = []
    error.value = null
    abierta.value = true
    buscar()
  }

  function cerrar(): void {
    abierta.value = false
  }

  async function buscar(): Promise<void> {
    buscando.value = true
    error.value = null
    const r = await api.buscarHuecos(profesionalId.value || null, desde.value || null)
    buscando.value = false
    if ('error' in r) {
      error.value = r.error
      huecos.value = []
      sinHorario.value = []
      return
    }
    huecos.value = r.huecos
    sinHorario.value = r.sinHorario
  }

  /** Agrupados por día, que es como los lee una persona — igual al `porDia` de index.html:3256-3257. */
  const huecosPorDia = computed(() => {
    const porDia = new Map<string, Hueco[]>()
    for (const h of huecos.value) {
      const d = ymd(new Date(h.desde))
      const lista = porDia.get(d) || []
      lista.push(h)
      porDia.set(d, lista)
    }
    return [...porDia.entries()].sort(([a], [b]) => a.localeCompare(b))
  })

  /** Igual a `tomarHueco()` de index.html:3279-3296. */
  async function tomar(h: Hueco): Promise<boolean> {
    const cuando = new Date(h.desde)
    const dia = cuando.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
    const hora = cuando.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
    if (!confirm(`¿Agendar el ${dia} a las ${hora}?`)) return false
    try {
      await api.tomarHueco({
        professional_id: h.professional_id,
        patient_id: pacienteId.value || null,
        starts_at: h.desde,
        ends_at: h.hasta,
        reason: motivo.value.trim() || null,
      })
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'No se pudo agendar'
      await buscar()
      return false
    }
    abierta.value = false
    const { cargarCitas } = useAgenda()
    await cargarCitas()
    return true
  }

  return { abierta, profesionalId, desde, pacienteId, motivo, huecosPorDia, sinHorario, buscando, error, abrir, cerrar, buscar, tomar }
}
