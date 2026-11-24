/**
 * Helpers de fecha propios de la grilla de agenda (semana/día), distintos de
 * `@redmedica/date-utils` (que es formateo de texto, no aritmética de
 * calendario) — igual a index.html:1766-1782.
 */
export function startOfWeek(d: Date): Date {
  const x = new Date(d)
  const wd = (x.getDay() + 6) % 7
  x.setHours(0, 0, 0, 0)
  x.setDate(x.getDate() - wd)
  return x
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export function ymd(d: Date): string {
  const x = new Date(d)
  return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0')
}

export function isToday(d: Date): boolean {
  return ymd(d) === ymd(new Date())
}

/** Combina fecha (yyyy-mm-dd) + hora (HH:MM) en hora LOCAL -> ISO para guardar. Igual a index.html:1782-1783. */
export function toISO(dateStr: string, timeStr: string): string {
  const [y, mo, da] = dateStr.split('-').map(Number)
  const [h, mi] = timeStr.split(':').map(Number)
  return new Date(y, mo - 1, da, h, mi, 0, 0).toISOString()
}

export const DOW = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
export const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

/** Igual a index.html:2574. */
export function hhmmMin(s: string): number {
  const p = String(s || '0:0').split(':')
  return Number(p[0]) * 60 + (Number(p[1]) || 0)
}
