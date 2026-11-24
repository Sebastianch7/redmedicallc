import { reactive } from 'vue'
import { resolve } from '@redmedica/data-access'
import { sb } from '../../../core/supabase'

export interface DiaAgendaCorta {
  dia: string
  horas: string[]
}

interface AgendaCortaResponse {
  ok?: boolean
  error?: string
  agendas?: Record<string, DiaAgendaCorta[]>
  desde?: string
}

interface EstadoAgendaCorta {
  dias: DiaAgendaCorta[]
  cargando: boolean
  error: string | null
  todas: boolean
}

const DIAS_VISTA = 4

const agendas = reactive<Record<string, EstadoAgendaCorta>>({})

/**
 * Agenda corta por médico (próximos 4 días, en columnas) — igual a
 * `cargarAgendaCorta()`/`pintarAgendaCorta()`/`masHoras()` de
 * portal.html:2298-2366. Un solo cache por id, reactivo (`reactive`, no hay
 * `pintar` a mano).
 */
export function useAgendaCorta() {
  async function cargar(ids: string[]): Promise<void> {
    if (!ids.length) return
    for (const id of ids) {
      agendas[id] = { dias: [], cargando: true, error: null, todas: false }
    }
    const r = await resolve<AgendaCortaResponse>(
      sb.rpc('portal_agenda_corta', { p_professionals: ids, p_dias: DIAS_VISTA })
    )
    if (!r.ok || !r.data.ok) {
      const mensaje = !r.ok ? r.error.message : r.data.error || 'No se pudo'
      for (const id of ids) agendas[id] = { dias: [], cargando: false, error: mensaje, todas: false }
      return
    }
    for (const id of ids) {
      agendas[id] = { dias: (r.data.agendas && r.data.agendas[id]) || [], cargando: false, error: null, todas: false }
    }
  }

  function masHoras(id: string): void {
    if (agendas[id]) agendas[id].todas = true
  }

  return { agendas, cargar, masHoras }
}
