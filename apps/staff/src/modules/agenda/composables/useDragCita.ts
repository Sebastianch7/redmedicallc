import { ref } from 'vue'
import { tienePermiso } from '../../../core/roleAccess'
import { useNotify } from '@redmedica/ui-kit'
import * as api from '../api'
import { useAgenda } from './useAgenda'
import { PX_PER_MIN } from '../constants'
import type { Cita } from '../types'

interface Destino {
  date: string
  profId: string | null
  mins: number
}

interface DragState {
  cita: Cita
  dur: number
  x0: number
  y0: number
  movido: boolean
  destino: Destino | null
}

/**
 * Arrastrar una cita para reprogramarla — igual a `hacerArrastrable()`/
 * `hacerSoltable()`/los listeners de `mousemove`/`mouseup` de
 * index.html:2802-2880. Es lo que más se hace en un mostrador: "corré al de
 * las 9 para las 10". Se puede mover a otra hora y, en vista de día, a otro
 * profesional.
 *
 * Incluye el flujo de sobrecupo (T4.agenda.4): `moverCita()` es una sola
 * función en el original que sirve tanto para el arrastre como para
 * cualquier otro movimiento de cita, y el RPC decide si hace falta
 * sobrecupo — no tiene sentido separar el reintento con motivo del
 * arrastre, harían falta los dos a la vez para que arrastrar a un hueco
 * ocupado funcione de verdad.
 */
const drag = ref<DragState | null>(null)
const arrastrandoId = ref<string | null>(null)

let listenersInstalados = false

function puedeArrastrar(cita: Cita): boolean {
  if (cita.status === 'atendida' || cita.status === 'anulada') return false
  return tienePermiso('agenda_gestionar')
}

function instalarListeners(): void {
  if (listenersInstalados) return
  listenersInstalados = true
  document.addEventListener('mousemove', onMouseMove)
  document.addEventListener('mouseup', onMouseUp)
}

function onMouseMove(ev: MouseEvent): void {
  const d = drag.value
  if (!d) return
  if (!d.movido && Math.abs(ev.clientY - d.y0) < 5 && Math.abs(ev.clientX - d.x0) < 5) return
  d.movido = true
  arrastrandoId.value = d.cita.id

  const col = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.daycol') as HTMLElement | null
  if (!col) {
    d.destino = null
    return
  }
  const { startHour, endHour } = useAgenda()
  const rect = col.getBoundingClientRect()
  let mins = Math.round((ev.clientY - rect.top) / PX_PER_MIN / 15) * 15 + startHour.value * 60
  mins = Math.max(startHour.value * 60, Math.min(mins, endHour.value * 60 - d.dur))
  d.destino = { date: col.dataset.date || '', profId: col.dataset.profId || null, mins }
}

async function onMouseUp(): Promise<void> {
  const d = drag.value
  drag.value = null
  document.body.style.userSelect = ''
  setTimeout(() => {
    arrastrandoId.value = null
  }, 250)
  if (!d || !d.movido || !d.destino || !d.destino.date) return

  const desde = new Date(d.destino.date + 'T00:00:00')
  desde.setMinutes(d.destino.mins)
  const hasta = new Date(desde.getTime() + d.dur * 60000)
  const mismaHora = Math.abs(desde.getTime() - new Date(d.cita.starts_at).getTime()) < 60000
  const mismoProf = (d.destino.profId || d.cita.professional_id) === d.cita.professional_id
  if (mismaHora && mismoProf) return

  await moverCita(d.cita, desde, hasta, d.destino.profId || d.cita.professional_id, false, null)
}

/** Igual a `moverCita()` de index.html:2863-2879. */
async function moverCita(cita: Cita, desde: Date, hasta: Date, profId: string, sobrecupo: boolean, motivo: string | null): Promise<boolean> {
  const { toast } = useNotify()
  const { cargarCitas } = useAgenda()
  const r = await api.moverCitaRpc(cita.id, desde.toISOString(), hasta.toISOString(), profId, sobrecupo, motivo)
  if (r.error && r.ok === undefined) {
    toast(r.error, 'err')
    return false
  }
  if (r.ok === false) {
    if (r.requiere_sobrecupo) {
      const m = prompt((r.error || '') + '\n\nMotivo del sobrecupo:')
      if (m === null || !m.trim()) {
        toast('No se movió la cita.', 'info')
        return false
      }
      return moverCita(cita, desde, hasta, profId, true, m.trim())
    }
    toast(r.error || 'No se pudo mover', 'err')
    return false
  }
  toast((r.sobrecupo ? 'Movida como sobrecupo. ' : 'Cita movida. ') + (r.aviso || ''), 'ok')
  await cargarCitas()
  return true
}

export function useDragCita() {
  function iniciar(cita: Cita, ev: MouseEvent): void {
    if (ev.button !== 0) return
    if (!puedeArrastrar(cita)) return
    ev.preventDefault()
    const dur = (new Date(cita.ends_at).getTime() - new Date(cita.starts_at).getTime()) / 60000 || 30
    drag.value = { cita, dur, x0: ev.clientX, y0: ev.clientY, movido: false, destino: null }
    document.body.style.userSelect = 'none'
    instalarListeners()
  }

  return { drag, arrastrandoId, iniciar, puedeArrastrarse: puedeArrastrar }
}
