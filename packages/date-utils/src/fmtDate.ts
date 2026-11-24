import { parseLocalDate } from './parseLocalDate'

/** Igual a `fmtDate()` en index.html:4456-4463 (formato dd/mm/aaaa manual, usado en `staff`). */
export function fmtDate(d: string | Date | number): string {
  const x = parseLocalDate(d)
  if (isNaN(x.getTime())) return '—'
  return String(x.getDate()).padStart(2, '0') + '/' + String(x.getMonth() + 1).padStart(2, '0') + '/' + x.getFullYear()
}

/** Igual a `hm()` en index.html:1769. */
export function hm(d: string | Date | number): string {
  const x = new Date(d)
  return String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0')
}

/** Igual a `fmtDateTime()` en index.html:4464. */
export function fmtDateTime(d: string | Date | number): string {
  return fmtDate(d) + ' ' + hm(d)
}
