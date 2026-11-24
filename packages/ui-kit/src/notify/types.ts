/** Vocabulario unificado: mismo set que usaban `.note-*` (index.html) y `.aviso.*` (portal.html). */
export type NotifyType = 'info' | 'ok' | 'warn' | 'err'

/** Botón dentro de un aviso flotante. Al tocarlo se ejecuta y el aviso se cierra. */
export interface NotifyAccion {
  texto: string
  alHacer: () => void
}
