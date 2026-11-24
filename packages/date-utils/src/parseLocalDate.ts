/**
 * Una fecha "yyyy-mm-dd" sin hora se interpreta por defecto como medianoche
 * UTC y retrocede un día en husos negativos (Venezuela/Chile). Se arma en
 * hora local para evitarlo — mismo fix que ya tenían `fecha()` (portal.html)
 * y `fmtDate()` (index.html), cada uno por su lado; acá queda en un solo lugar.
 */
export function parseLocalDate(value: string | Date | number): Date {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number)
    return new Date(y, m - 1, d)
  }
  return new Date(value)
}
