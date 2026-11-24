/** Igual a fmt(s) en medicos.html:623-624 — "mié, 30 sept, 10:00". */
export function fmtHorario(s: string): string {
  return new Date(s).toLocaleString('es', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** "12 oct 2026" — fecha de una publicación. */
export function fmtFecha(s: string): string {
  return new Date(s).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** "mar 2019 – Actualidad", o lo que haya de las dos puntas. */
export function rangoFechas(desde?: string, hasta?: string): string {
  return [desde, hasta].filter(Boolean).join(' – ')
}
