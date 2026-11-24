/**
 * Igual a `ageFromBirthdate()` en index.html:4445-4452. A propósito NO usa
 * `parseLocalDate` (a diferencia de `fecha()`/`fmtDate()`) — se preserva el
 * comportamiento exacto del original, que parsea `bd` con `new Date()` directo.
 */
export function ageFromBirthdate(bd: string | Date | number | null | undefined): number | null {
  if (!bd) return null
  const b = new Date(bd)
  const n = new Date()
  let a = n.getFullYear() - b.getFullYear()
  const m = n.getMonth() - b.getMonth()
  if (m < 0 || (m === 0 && n.getDate() < b.getDate())) a--
  return a >= 0 && a < 150 ? a : null
}
