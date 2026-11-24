import { reactive } from 'vue'
import type { NotifyAccion, NotifyType } from './types'

interface ToastState {
  visible: boolean
  message: string
  type: NotifyType
  /** Botón opcional dentro del aviso (ej. "Abrir" en un mensaje nuevo). */
  accion: NotifyAccion | null
  /** Cambia con cada aviso: el host lo usa como `key` para que uno nuevo entre con su animación. */
  id: number
}

/** Igual a la duración fija del `toast()` original de index.html. */
const DEFAULT_DURATION_MS = 2600

/**
 * Slot único (no cola): un `toast()` nuevo reemplaza y reinicia el timer del
 * anterior, igual que el `#toast` compartido de index.html.
 */
const state = reactive<ToastState>({ visible: false, message: '', type: 'info', accion: null, id: 0 })
let timer: ReturnType<typeof setTimeout> | undefined
let restante = 0
let desde = 0

function programarCierre(ms: number): void {
  clearTimeout(timer)
  restante = ms
  desde = Date.now()
  timer = setTimeout(() => {
    state.visible = false
  }, ms)
}

/**
 * API unificada de notificaciones: reemplaza `toast()` (index.html, flotante)
 * y `aviso()`/`.note-*` (portal.html/index.html, inline). Montar
 * `<NotifyHost/>` una sola vez por app para que `toast()` tenga dónde
 * renderizarse; usar `<NotifyInline/>` donde antes iba `.aviso`/`.note`.
 */
export function useNotify() {
  function toast(message: string, type: NotifyType = 'info', durationMs = DEFAULT_DURATION_MS, accion: NotifyAccion | null = null) {
    state.message = message
    state.type = type
    state.accion = accion
    state.id++
    state.visible = true
    programarCierre(durationMs)
  }

  return { toast }
}

export const notifyState = state

/** El host lo usa: con el mouse encima el aviso no se va, y al salir sigue el tiempo que le quedaba. */
export const notifyPausa = {
  pausar(): void {
    if (!state.visible) return
    clearTimeout(timer)
    restante = Math.max(0, restante - (Date.now() - desde))
  },
  seguir(): void {
    if (state.visible) programarCierre(Math.max(restante, 1200))
  },
  cerrar(): void {
    clearTimeout(timer)
    state.visible = false
  },
}
