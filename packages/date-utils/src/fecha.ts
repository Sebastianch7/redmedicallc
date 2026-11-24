import { parseLocalDate } from './parseLocalDate'

/** Igual a `fecha()` en portal.html:652-664 (formato es-CL, dd/mm/aaaa). */
export function fecha(f: string | Date | number | null | undefined, conHora?: boolean): string {
  if (!f) return '—'
  const d = parseLocalDate(f)
  if (isNaN(d.getTime())) return '—'
  const o: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', year: 'numeric' }
  if (conHora) {
    o.hour = '2-digit'
    o.minute = '2-digit'
  }
  return d.toLocaleDateString('es-CL', o)
}
